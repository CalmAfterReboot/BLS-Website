# Go runner

Compiles and tests one Go package in the visitor's own browser, for the lesson
exercises in the members area. Nothing is sent to a server.

## How it fits together

- The lesson page (`src/components/vip/GoExercise.tsx`) shows the editor and
  puts this site in a hidden frame.
- An exercise is defined in the private content repository,
  `exercise/<page>.json`: `title`, `files` (paths named in the lesson), `edit`
  (the ones that can be changed) and `tasks`. The code is read from the lesson.
- This folder is its own site, on its own address, so the code being run cannot
  read the lesson pages or the sign-in.

## Turn it on

1. In Vercel, add a second project from this repository with the root directory
   `runner`. No environment variables are needed.
2. In the main website project, set `RUNNER_URL` to the new project's address
   and redeploy.

Until `RUNNER_URL` is set, no exercise is shown. To turn it off again, remove
the variable and redeploy.

The pages allowed to use the runner are listed in `vercel.json`
(`frame-ancestors`) and `build.mjs` (`parents`). Change both together.

## Test it

    RUNNER_PARENTS=http://localhost:4600 npm run build
    npm test -- <folder with the exercise's .go files>

## Limits

- No race detector, one processor thread, no real network.
- Only the standard library packages listed in `build.mjs`.
- A run is stopped 30 seconds after compiling starts.
- Keep the Go version in `build.mjs` the same as the course's.
