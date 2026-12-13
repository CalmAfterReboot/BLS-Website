---
title: Managing this site's content from the browser
summary: >-
  Posts on this site are written in a Git-backed editor. Every save is a commit,
  so there is no database to run and nothing outside the free tier.
date: 2026-12-13
layer: Platform
draft: false
---
This post exists so the posts section has something in it while the editor is being set up. It also explains how the editor works.

## How it works

The editor writes Markdown files into the site's repository. Saving a post makes a commit, the commit triggers a build, and the build publishes the page. There is no database and no separate content service to host.

- **Content lives with the code.** Every change has history, a diff and a revert.
- **Sign-in is GitHub.** Only accounts with write access to the repository can save.
- **It stays on the free tier.** Builds run on the existing hosting plan and the editor itself is part of the site.

## Why not a database or WordPress

A database adds a service to run, back up and secure for content that changes a few times a month. WordPress adds a second site to patch. For a small site, the repository already does the job.
