# Incident Case Study: VPN Failure Cascade Revealing a Stacked-Fault Estate

**Concept:** A single "can't connect to the VPN" ticket turned out to be several unrelated faults stacked on top of each other. This write-up is about the diagnostic order that separates them, and about turning one break-fix ticket into findings someone upstream can act on.

**Pattern:** Small on-premises estate: an SME-class edge router terminating client VPNs, a single Remote Desktop Session Host, and remote users on consumer broadband

**Role:** Second/third-line engineer (incident response)

**Outcome:** VPN restored, RDS root cause identified, six architectural findings surfaced and routed

---

## Presenting symptom

A remote user working from abroad reported they could not connect to the office VPN. Client-side error:

> *The L2TP connection attempt failed because certificate validation on the remote computer failed.*

Single-user impact, and no other open tickets against the same environment.

## Initial hypothesis (and why I was wrong)

The error message points at machine certificate validation. The obvious first move is to disable cert validation on the client or check the certificate chain on the router.

I asked the user one diagnostic question rather than running through a checklist: *did other users connect successfully today?* Answer was that some users worked, some did not. That immediately ruled out "router cert expired" — a cert-side fault would affect everyone simultaneously.

The error message was misleading. The vendor's VPN client surfaces multiple unrelated failures as "certificate validation failed," including IKE proposal mismatches and IPsec security policy rejections. It is a known UX defect in that client that I should have recognised earlier.

## Diagnostic chain

### Layer 1 — Router IPsec policy mismatch

Pulled the edge router's config and confirmed that its IPsec Security Method was set to "Medium" — which on that vendor's firmware accepts AH-based proposals. The client was offering ESP with AES256/SHA1/DH14.

**First intervention (judgement call under live incident):** Flipped router IPsec Security Method from Medium to High to align with the client's ESP proposal. Risk: changes affect every dial-in user. Verbal sign-off obtained, change logged in ticket.

**Result:** Made it worse. Router syslog (filtered on VPN, which required correcting the syslog filter twice — the default "All" filter drowns out IKE events) showed:

```
[IPSEC/IKE][@<peer>] state transition fail: STATE_MAIN_R0
IPsec Security Level[High]: Ignore Phase1 SA proposals of DES/3DES/MD5/SHA1/DH G1 G2 G5
```

The "High" setting on that vendor's firmware rejects SHA1 outright, accepting only SHA256+. The client was offering SHA1. My change had created a new fault, not fixed the existing one.

**Lesson:** I had misread the vendor's labelling — Medium vs High on that firmware is about *cipher strength*, not about AH vs ESP. I corrected the change (reverted to Medium) and re-evaluated.

### Layer 2 — Router firmware

Once the security level was reverted, I checked firmware state. The router was running a firmware build several years old. The vendor had shipped multiple subsequent point releases addressing L2TP/IPsec NAT-T issues and several CVEs against that model.

**Second intervention:** Firmware upgrade under live change. Process:
1. Configuration backup downloaded to local + attached to ticket (the `.cfg` file contains all VPN PSKs and dial-in credentials in recoverable form — handled per credential-handling policy)
2. Identified the correct firmware variant for the WAN line type (some vendors ship carrier-specific builds; choosing the wrong one breaks PPPoE)
3. Selected the image that preserves configuration rather than the one that factory-resets. The vendor's file naming is counter-intuitive; this caught me out and I corrected the selection before flashing
4. Out-of-band recovery considered: confirmed someone on-site could power-cycle the device if it bricked
5. Flash performed, router rebooted, came back on the same config within minutes

**Result:** VPN handshake completed. User connected. Tunnel stable.

### Layer 3 — RDS connection still failing

VPN was up, ping to internal terminal server was working (with very high jitter: latency spiking to more than ten times its baseline), but `mstsc` to the terminal server hung indefinitely at "Estimating connection quality."

I spent a long time on this layer trying client-side workarounds:
- Forcing RDP "Modem (56kbps)" performance profile
- Editing `.rdp` file to disable `bandwidthautodetect` and `networkautodetect`
- Setting `fClientDisableUDP` registry key on the user's machine
- Testing alternative client (Windows App)
- Investigating FSLogix logs on the terminal server (Event Viewer)

None resolved the symptom.

### Layer 4 — Actual root cause

The hang eventually surfaced as a clear error:

```
A licensing error occurred while the client was attempting to connect (Licensing timed out)
Error code: 0xf06
```

`lsdiag.msc` on the terminal server confirmed:
- Configured as its own RD Licensing server
- Per-User licensing mode
- **Zero CALs installed**
- Grace period had recently expired

**The original "Estimating connection quality" hang was the licensing handshake timing out.** The connection-quality UI is what the RDP client shows while the licensing request is in flight; if licensing never completes, the UI never updates. The time I spent on RDP transport tuning was investigating the wrong layer.

**Lesson (the important one):** When an RDP session hangs at logon stages, `lsdiag.msc` is a 30-second check that should be done before any client-side troubleshooting. I had gone deep on bandwidth/transport before checking licensing, and it cost time.

## Resolution

- **VPN:** Restored. Firmware updated to current. IPsec policy reverted to Medium for backward compatibility with existing client profiles (SHA1-based) — flagged for hardening project (see findings below).
- **RDS:** Root cause identified, not fixed within the incident. Requires CAL procurement, which is outside 2nd line scope. Handed to account/licensing owner with full diagnostic write-up.
- **User:** Informed that RDS would not be available until licensing was resolved; given realistic timeline.

## Architectural findings surfaced by the incident

Routine break-fix would close the ticket here. I logged the following as separate items for proper follow-up:

1. **Firmware EOL exposure.** The perimeter firewall had been running unsupported firmware with known CVEs for years. No patch management process visible for this device class.
2. **Weak IPsec policy.** SHA1 and DH groups <14 still accepted. Recommend phased migration of client profiles to SHA256/DH14+ followed by router policy tightening.
3. **VPN protocol sprawl.** Syslog showed users dialling in via PPTP, OpenVPN, *and* L2TP/IPsec against the same router. PPTP is cryptographically broken; OpenVPN was misconfigured and failing. Recommend standardisation on a single transport with SSL VPN as a fallback for hostile networks.
4. **WAN line quality.** Observed order-of-magnitude jitter on the FTTC line (copper last-mile, marginal SNR). This is the underlying cause of poor remote-user experience and cannot be fixed in software. Recommend FTTP availability check.
5. **RDS hygiene.** `quser` revealed disconnected sessions persisting for weeks. No idle/disconnect timeout policy. Licensing pool was at zero, indicating no CAL procurement process or inventory tracking.
6. **International user architecture.** The user was working from another country over consumer broadband, reaching a single on-premises terminal server via L2TP/IPsec. That architecture is fundamentally constrained by distance, latency and consumer-ISP packet handling. No amount of router tuning will deliver an acceptable experience. The correct answer is regional AVD or RD Gateway over TLS/443. Flagged for account-level architecture review.

## Self-assessment

**What I did well:**

- Didn't accept the initial error message at face value
- Got the missing diagnostic data (router syslog) before making the second change
- Held the line on a known licensing-violation workaround when it would have been an easy shortcut
- Separated incident-scope work from follow-up findings instead of bundling everything into one ticket
- Recognised when the problem had exited my scope (licensing procurement, account-level architecture)

**What I'd do differently:**

- `lsdiag.msc` first when RDP hangs at logon — would have saved most of the time spent on transport tuning
- Don't change router IPsec policy mid-incident without testing on a non-production endpoint first
- Build the diagnostic order into a personal runbook so I don't have to invent it under pressure each time

## Lessons that apply to any environment

1. **The error message is rarely the diagnosis.** Especially with consumer-grade VPN clients that aggregate failure modes into a single user-facing string.
2. **Filter your logs.** I spent a full diagnostic cycle reading general traffic in the syslog because the default filter wasn't narrowed to VPN events. Defaults are rarely useful.
3. **Stacked faults are the norm in long-lived SME estates.** This incident contained at least two unrelated faults (firmware bug + licensing gap) that happened to surface on the same day. Don't assume one root cause.
4. **The cheap shortcut is usually the licensing violation.** Resetting the RDS grace period via registry would have unblocked the user in 30 seconds. It's also traceable, breaches Microsoft's licensing terms, and is the kind of decision that ends client relationships. The professional answer is to identify the gap, document it, and escalate procurement.
5. **A 2nd line ticket often reveals a strategic problem.** The job is to close the ticket *and* surface the strategic problem in a way that someone upstream can act on. If you only do the first part, the same ticket comes back in 3 months.

---

*Anonymised: this write-up describes the pattern, not the organisation. Organisation, sector, location, people, dates, device models, addresses and hostnames have been removed or generalised. Public error codes and Microsoft tooling are kept because they are what make the diagnosis reusable.*
