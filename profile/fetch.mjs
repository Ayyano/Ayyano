// Fetches real GitHub stats for the profile cards into profile/data/github.json.
// Runs in the daily GitHub Action with GITHUB_TOKEN. Without a token it exits
// quietly (render.mjs then uses clearly-labelled sample data).
import { readFile, writeFile, mkdir } from "node:fs/promises";

const token = process.env.GITHUB_TOKEN;
if (!token) {
  console.log("No GITHUB_TOKEN — skipping fetch.");
  process.exit(0);
}

const cfg = JSON.parse(await readFile(new URL("./config.json", import.meta.url), "utf8"));
const username = cfg.username;

const to = new Date();
const from = new Date(to.getTime() - 364 * 864e5);
const query = `
  query($login: String!, $from: DateTime!, $to: DateTime!, $searchQuery: String!) {
    search(query: $searchQuery, type: REPOSITORY, first: 1) { repositoryCount }
    user(login: $login) {
      followers { totalCount }
      repositories(first: 100, ownerAffiliations: OWNER) {
        totalCount
        nodes {
          stargazerCount
          languages(first: 10, orderBy: { field: SIZE, direction: DESC }) {
            edges { size node { name } }
          }
        }
      }
      contributionsCollection(from: $from, to: $to) {
        totalCommitContributions
        totalPullRequestContributions
        totalIssueContributions
        contributionCalendar {
          totalContributions
          weeks { contributionDays { date contributionCount } }
        }
      }
    }
  }`;

const res = await fetch("https://api.github.com/graphql", {
  method: "POST",
  headers: {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
    "User-Agent": "ayyano-profile-cards"
  },
  body: JSON.stringify({
    query,
    variables: { login: username, from: from.toISOString(), to: to.toISOString(), searchQuery: `user:${username}` }
  })
});
if (!res.ok) {
  console.error(`GitHub GraphQL failed: ${res.status} ${await res.text()}`);
  process.exit(1);
}
const json = await res.json();
if (json.errors?.length) {
  console.error("GitHub GraphQL errors:", JSON.stringify(json.errors));
  process.exit(1);
}
const user = json.data.user;
const contrib = user.contributionsCollection;

const languages = {};
let stars = 0;
for (const repo of user.repositories.nodes) {
  stars += repo.stargazerCount;
  for (const edge of repo.languages?.edges ?? []) {
    languages[edge.node.name] = (languages[edge.node.name] ?? 0) + edge.size;
  }
}

// GraphQL repositories(ownerAffiliations: OWNER).totalCount under the Action
// GITHUB_TOKEN only counts repos visible to that token (23), not the user's
// real public repo count (37). The REST user endpoint's public_repos field
// reports the true public count, so prefer it when available. Call it
// WITHOUT Authorization: the Actions GITHUB_TOKEN is rejected on /users,
// while the unauthenticated public endpoint returns public_repos fine.
let repos = user.repositories.totalCount;
let reposSource = "GraphQL totalCount (fallback)";
try {
  const rest = await fetch(`https://api.github.com/users/${encodeURIComponent(username)}`, {
    headers: {
      Accept: "application/vnd.github+json",
      "User-Agent": "ayyano-profile-cards"
    }
  });
  if (rest.ok) {
    const profile = await rest.json();
    if (Number.isFinite(profile.public_repos)) {
      repos = profile.public_repos;
      reposSource = "REST public_repos (unauthenticated)";
    } else {
      console.log("REST public_repos missing/non-numeric; keeping GraphQL count.");
    }
  } else {
    console.log(`REST public_repos lookup failed (${rest.status}); keeping GraphQL count ${repos}.`);
  }
} catch (err) {
  console.log(`REST public_repos lookup error (${err.message}); keeping GraphQL count ${repos}.`);
}
// Unauthenticated REST can still 403 on shared runner IPs (60/hr limit), and
// it did on 2026-12-24. Authenticated GraphQL search counts the user's
// public repos, and config.publicReposFloor (verified count, bump when repos
// are added) is the last-resort floor so the card never regresses to the
// token-visible 23.
const searchCount = json.data.search?.repositoryCount;
if (Number.isFinite(searchCount) && searchCount > repos) {
  repos = searchCount;
  reposSource = "GraphQL search repositoryCount";
}
const floor = cfg.publicReposFloor;
if (Number.isFinite(floor) && floor > repos) {
  repos = floor;
  reposSource = "config publicReposFloor";
}
console.log(`Repos count ${repos} from ${reposSource}.`);

const days = contrib.contributionCalendar.weeks.flatMap(w => w.contributionDays);
const data = {
  commits: contrib.totalCommitContributions,
  prs: contrib.totalPullRequestContributions,
  issues: contrib.totalIssueContributions,
  stars,
  repos,
  followers: user.followers.totalCount,
  languages,
  days,
  totalContributions: contrib.contributionCalendar.totalContributions
};

await mkdir(new URL("./data/", import.meta.url), { recursive: true });
await writeFile(new URL("./data/github.json", import.meta.url), JSON.stringify(data, null, 2) + "\n");
console.log(`Wrote profile/data/github.json — repos=${repos}, commits=${data.commits}, contributions=${data.totalContributions}`);
