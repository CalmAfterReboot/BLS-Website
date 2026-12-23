# Members area: Ask assistant and command reference

Every members page is a workspace: navigation on the left, the page in the middle and, when open, a side panel on the right with two tabs.

- **Ask**: highlight text on the page (a command, an error, a term) and press **Ask** in the small bar that appears, or type any question. The answer streams into the panel. The assistant sees the page you are on and the text you highlighted.
- **Reference**: a quick refresher and command list for each tool in the course. Search across every sheet, or highlight a word on the page and press **Look up**. The sheets are the pages under `reference/` in the private content repo, so you edit them like any other page.

On screens narrower than 1280 pixels the navigation moves to the bar at the top and the panel opens as a sheet from the bottom.

## Switching the assistant on

The assistant is off until the server has model settings. Nothing about them ever reaches the browser.

1. In Cloudflare, go to **Manage account → Account API tokens → Create token**, choose a custom token with one permission, **Workers AI → Read**, for this account only. Copy it.
2. Copy the **Account ID** from the Cloudflare dashboard (Workers AI page, **Use REST API**).
3. In Vercel, project settings, **Environment Variables**, Production only, add both as Sensitive:
   - `CLOUDFLARE_ACCOUNT_ID`
   - `CLOUDFLARE_AI_TOKEN`
4. Redeploy. The **Ask** button appears for the owner.

Optional settings:

| Variable | What it does | Default |
| --- | --- | --- |
| `ASSISTANT_MODEL` | Main Workers AI model | `@cf/openai/gpt-oss-120b` |
| `ASSISTANT_FALLBACK_MODEL` | Tried when the main model is refused or busy; `none` for no fallback | `@cf/nvidia/nemotron-3-120b-a12b` |
| `ASSISTANT_REASONING` | `low`, `medium` or `high` thinking for gpt-oss models | `medium` |
| `GROQ_API_KEY` | Adds Groq as a last fallback, with its own free daily limits | off |
| `GROQ_MODEL` | Model on Groq | `openai/gpt-oss-120b` |
| `ASSISTANT_BASE_URL` and `ASSISTANT_API_KEY` | Use any server with the OpenAI chat format instead of Cloudflare, for example a model router on the home cluster later | off |

## Cost and limits

Workers AI's free plan gives 10,000 units a day and refuses further calls until midnight UTC rather than billing, so it cannot run up a bill on the free plan. A typical question with page text uses roughly 200 units on gpt-oss-120b, so expect around 40 to 50 questions a day; this is an estimate, not a measurement. Groq's free plan for gpt-oss-120b allows 100 requests and 200,000 tokens a day and 8,000 tokens a minute, so the assistant sends Groq a shorter page excerpt.

gpt-oss-120b on Workers AI is listed with zero data retention. Even so, questions and page text leave the site for the model provider: keep secrets, tenant IDs and work data out.

## Instructions

The assistant gets two sets of instructions on every question:

1. Base rules in this repo (`src/lib/vip/assistant/prompt.ts`): generic safety and style rules, nothing personal.
2. `assistant/instructions.md` in the private content repo: who you are, what the platform is, how you like answers. Edit it from the members area; the next question uses it. If it cannot be read, the base rules still apply.

## Security

See the assistant rows in [the threat model](threat-model.md). The tests in `tests/vip/assistant-http.test.mjs` prove that only the owner can ask, that the key, model name, instructions and provider errors never reach the browser, and that none of them is in the downloadable JavaScript.
