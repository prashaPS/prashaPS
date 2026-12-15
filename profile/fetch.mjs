import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CONFIG_PATH = path.join(__dirname, 'config.json');
const DATA_DIR = path.join(__dirname, 'data');
const OUT_PATH = path.join(DATA_DIR, 'github.json');

const QUERY = `
query($login: String!, $from: DateTime!, $to: DateTime!) {
  user(login: $login) {
    name
    login
    followers {
      totalCount
    }
    repositories(first: 100, ownerAffiliations: OWNER, privacy: PUBLIC, isFork: false) {
      totalCount
      nodes {
        name
        stargazerCount
        languages(first: 10, orderBy: { field: SIZE, direction: DESC }) {
          edges {
            size
            node {
              name
              color
            }
          }
        }
      }
    }
    pullRequests {
      totalCount
    }
    issues {
      totalCount
    }
    contributionsCollection(from: $from, to: $to) {
      totalCommitContributions
      restrictedContributionsCount
      totalPullRequestContributions
      totalIssueContributions
      contributionCalendar {
        totalContributions
        weeks {
          contributionDays {
            date
            contributionCount
            contributionLevel
          }
        }
      }
    }
  }
}
`;

function computeStreaks(days) {
  const sorted = [...days].sort((a, b) => a.date.localeCompare(b.date));

  let longestCount = 0;
  let longestStart = null;
  let longestEnd = null;

  let runCount = 0;
  let runStart = null;

  for (const day of sorted) {
    if (day.contributionCount > 0) {
      if (runCount === 0) runStart = day.date;
      runCount += 1;
      if (runCount >= longestCount) {
        longestCount = runCount;
        longestStart = runStart;
        longestEnd = day.date;
      }
    } else {
      runCount = 0;
      runStart = null;
    }
  }

  // Current streak: check backwards from the latest day (allow today to be 0 if yesterday > 0)
  let currentCount = 0;
  let currentStart = null;
  let currentEnd = null;
  let idx = sorted.length - 1;

  if (idx >= 0 && sorted[idx].contributionCount === 0) {
    idx -= 1;
  }

  while (idx >= 0 && sorted[idx].contributionCount > 0) {
    if (currentEnd === null) currentEnd = sorted[idx].date;
    currentStart = sorted[idx].date;
    currentCount += 1;
    idx -= 1;
  }

  return {
    current: {
      count: currentCount,
      start: currentStart,
      end: currentEnd,
    },
    longest: {
      count: longestCount,
      start: longestStart,
      end: longestEnd,
    },
  };
}

function levelToInt(level) {
  switch (level) {
    case 'FIRST_QUARTILE':
      return 1;
    case 'SECOND_QUARTILE':
      return 2;
    case 'THIRD_QUARTILE':
      return 3;
    case 'FOURTH_QUARTILE':
      return 4;
    default:
      return 0;
  }
}

async function main() {
  const token = process.env.GITHUB_TOKEN;
  if (!token) {
    console.log('No GITHUB_TOKEN found — skipping live fetch (render.mjs will use sample data).');
    return;
  }

  const config = JSON.parse(await fs.readFile(CONFIG_PATH, 'utf8'));
  const to = new Date();
  const from = new Date(to);
  from.setUTCFullYear(from.getUTCFullYear() - 1);

  const response = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      'User-Agent': `${config.username}-profile-cards`,
    },
    body: JSON.stringify({
      query: QUERY,
      variables: {
        login: config.username,
        from: from.toISOString(),
        to: to.toISOString(),
      },
    }),
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`GitHub GraphQL error ${response.status}: ${body}`);
  }

  const payload = await response.json();
  if (payload.errors?.length) {
    throw new Error(`GitHub GraphQL errors: ${JSON.stringify(payload.errors)}`);
  }

  const user = payload.data?.user;
  if (!user) {
    throw new Error(`GitHub user "${config.username}" not found.`);
  }

  const repoNodes = user.repositories?.nodes ?? [];
  let totalStars = 0;
  const languageTotals = new Map();

  for (const repo of repoNodes) {
    totalStars += repo.stargazerCount ?? 0;
    for (const edge of repo.languages?.edges ?? []) {
      const name = edge.node?.name;
      const color = edge.node?.color ?? '#888888';
      if (!name || !edge.size) continue;
      const existing = languageTotals.get(name) ?? { name, color, size: 0 };
      existing.size += edge.size;
      languageTotals.set(name, existing);
    }
  }

  const totalLangBytes = [...languageTotals.values()].reduce((acc, l) => acc + l.size, 0) || 1;
  const languages = [...languageTotals.values()]
    .sort((a, b) => b.size - a.size)
    .map((l) => ({
      name: l.name,
      color: l.color,
      size: l.size,
      percent: Number(((l.size / totalLangBytes) * 100).toFixed(2)),
    }));

  const calendar = user.contributionsCollection.contributionCalendar;
  const weeks = (calendar.weeks ?? []).map((week) =>
    (week.contributionDays ?? []).map((day) => ({
      date: day.date,
      count: day.contributionCount,
      level: levelToInt(day.contributionLevel),
    }))
  );
  const allDays = weeks.flat().map((d) => ({ date: d.date, contributionCount: d.count }));
  const streaks = computeStreaks(allDays);

  const commits =
    (user.contributionsCollection.totalCommitContributions ?? 0) +
    (user.contributionsCollection.restrictedContributionsCount ?? 0);

  const output = {
    fetchedAt: new Date().toISOString(),
    sample: false,
    username: user.login,
    followers: user.followers?.totalCount ?? 0,
    stats: {
      commits,
      prs: Math.max(
        user.pullRequests?.totalCount ?? 0,
        user.contributionsCollection.totalPullRequestContributions ?? 0
      ),
      issues: Math.max(
        user.issues?.totalCount ?? 0,
        user.contributionsCollection.totalIssueContributions ?? 0
      ),
      stars: totalStars,
      repos: user.repositories?.totalCount ?? repoNodes.length,
    },
    languages,
    calendar: {
      totalContributions: calendar.totalContributions ?? 0,
      weeks,
      streaks,
    },
  };

  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(OUT_PATH, JSON.stringify(output, null, 2) + '\n', 'utf8');
  console.log(`Saved GitHub profile data to ${OUT_PATH}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
