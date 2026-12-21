const token = process.env.GITHUB_TOKEN;
const login = 'YashKrTripathi';

async function query(fields, variables = {}, params = '') {
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      query: 'query ' + params + ' {user(login:"' + login + '"){' + fields + '}}',
      variables,
    }),
  });
  if (!res.ok) throw Error('GitHub returned ' + res.status);
  const result = await res.json();
  if (result.errors) throw Error(result.errors[0].message);
  return result.data.user;
}

async function projects(outside) {
  const field = outside ? 'repositoriesContributedTo' : 'repositories';
  const filters = outside ? 'includeUserRepositories:false' : 'ownerAffiliations:[OWNER]';
  let cursor = null;
  const all = [];
  do {
    const data = await query(
      field +
        '(first:100,after:$cursor,privacy:PUBLIC,' +
        filters +
        `) {
      pageInfo {hasNextPage endCursor}
      nodes {nameWithOwner isPrivate isFork url primaryLanguage{name} stargazerCount
        languages(first:50,orderBy:{field:SIZE,direction:DESC}){edges{size node{name color}}}
      }
    }`,
      { cursor },
      '($cursor:String)',
    );
    const page = data[field];
    all.push(...page.nodes.filter((item) => !item.isPrivate));
    cursor = page.pageInfo.hasNextPage ? page.pageInfo.endCursor : null;
  } while (cursor);
  return all.sort((a, b) => a.nameWithOwner.localeCompare(b.nameWithOwner, 'en'));
}

export async function collect() {
  if (!token) throw Error('Run the profile workflow with its repository token.');
  const owned = await projects(false);
  const outside = await projects(true);
  const { createdAt } = await query('createdAt');
  const days = new Map();
  const now = new Date();
  for (let year = Number(createdAt.slice(0, 4)); year <= now.getUTCFullYear(); year++) {
    const from = year + '-01-01T00:00:00Z';
    const to = new Date(Math.min(now.getTime(), Date.parse(year + '-12-31T23:59:59Z'))).toISOString();
    const { contributionsCollection: activity } = await query(
      `
      contributionsCollection(from:$from,to:$to){
        contributionCalendar{weeks{ contributionDays{date contributionCount} }}
      }`,
      { from, to },
      '($from:DateTime!, $to:DateTime!)',
    );
    for (const week of activity.contributionCalendar.weeks) {
      for (const d of week.contributionDays) {
        if (
          d.date >= createdAt.slice(0, 10) &&
          d.date.slice(0, 4) === String(year) &&
          d.date <= to.slice(0, 10)
        )
          days.set(d.date, d.contributionCount);
      }
    }
  }
  if (!days.size || !owned.length) throw Error('Incomplete profile data');
  return { owned, outside, days: [...days.entries()].sort(), createdAt };
}
