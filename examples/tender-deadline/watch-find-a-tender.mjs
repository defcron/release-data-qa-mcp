const [ocid, reviewed, ...extra] = process.argv.slice(2);
const ocidPattern = /^ocds-h6vhtk-[0-9a-f]{6}$/;
const noticePattern = /^\d{6}-\d{4}$/;
const timestampPattern = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/;
const noticeTags = new Set(['tender', 'tenderUpdate', 'tenderAmendment', 'tenderCancellation']);

async function main() {
  if (!ocidPattern.test(ocid ?? '') || (reviewed !== undefined && !noticePattern.test(reviewed)) || extra.length) {
    throw new Error('Usage: node watch-find-a-tender.mjs OCID [LAST_REVIEWED_NOTICE_ID]');
  }
  const url = `https://www.find-tender.service.gov.uk/api/1.0/ocdsReleasePackages/${ocid}`;
  const response = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(15000) });
  if (!response.ok) throw new Error(`Find a Tender returned HTTP ${response.status} for ${ocid}.`);
  const data = await response.json();
  if (!Array.isArray(data.releases) || data.links?.next ||
      data.releases.some(release => release?.ocid !== ocid || !Array.isArray(release.tag))) {
    throw new Error('Expected a complete release package for the requested OCID.');
  }
  const notices = data.releases.filter(release => release.tag.some(tag => noticeTags.has(tag)));
  if (!notices.length || notices.some(release => !noticePattern.test(release.id ?? '') ||
      !timestampPattern.test(release.date ?? '') || !Number.isFinite(Date.parse(release.date)) ||
      !release.tender || typeof release.tender !== 'object' || Array.isArray(release.tender))) {
    throw new Error('Expected tender notices with valid IDs, publication times, and tender records.');
  }
  notices.sort((a, b) => Date.parse(a.date) - Date.parse(b.date));
  if (new Set(notices.map(release => release.id)).size !== notices.length ||
      notices.some((release, i) => i > 0 && Date.parse(release.date) === Date.parse(notices[i - 1].date))) {
    throw new Error('Publication order is ambiguous. Review the notice history manually.');
  }
  const tender_history = notices.map(({ id, date }) => ({ id, date }));
  if (reviewed === undefined) return {
    status: 'baseline_available', ocid, baseline: notices.at(-1).id, tender_history,
  };
  const index = notices.findIndex(release => release.id === reviewed);
  if (index < 0) throw new Error('The last reviewed notice was not found in this OCID’s tender history.');
  const next = notices[index + 1];
  if (!next) return { status: 'no_newer_tender_notice', ocid, reviewed, tender_history };
  const request = { before: notices[index], after: next };
  if (Buffer.byteLength(JSON.stringify(request)) > 262144) {
    throw new Error('The two releases exceed the comparison API’s 256 KiB request limit.');
  }
  return { status: 'comparison_available', ocid, reviewed, next_notice: next.id, request };
}

try {
  console.log(JSON.stringify(await main(), null, 2));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
