# Submit a hymn video

Contributors can propose YouTube videos through the **Add hymn video** GitHub Actions workflow. The workflow validates the catalog, hymn number, and YouTube link, updates the matching `videos.json`, runs the repository checks, and opens a draft pull request for review.

## Run the workflow

1. Open the repository's **Actions** tab.
2. Select **Add hymn video** and choose **Run workflow**.
3. Enter the catalog key (such as `english`, `sdah`, or `shona`), hymn number, and YouTube link.
4. Run the workflow and review the draft pull request it creates.
5. Mark the draft pull request **Ready for review** to run pull request checks, then merge into `main`.

Supported links use `https://www.youtube.com/watch?v=VIDEO_ID`, `https://youtube.com/watch?v=VIDEO_ID`, or `https://youtu.be/VIDEO_ID`. The stored URL is canonicalized to `https://youtu.be/VIDEO_ID`. Unlisted videos are allowed. A video ID already listed for the selected hymn is rejected.

Repository administrators must allow GitHub Actions to create pull requests under **Settings → Actions → General → Workflow permissions**. The workflow uses the built-in GitHub token and does not need an additional secret. Merging the pull request into `main` triggers the normal deployment workflow.
