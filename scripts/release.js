const fs = require('fs');
const path = require('path');
const readline = require('readline');
const { execFileSync } = require('child_process');

const VALID_BUMPS = new Set(['patch', 'minor', 'major', 'none']);

/**
 * Increments a SemVer string (`MAJOR.MINOR.PATCH`) according to bumpType.
 * @param {string} version
 * @param {'patch'|'minor'|'major'|'none'} bumpType
 * @returns {string}
 */
function bumpSemver(version, bumpType) {
    if (!VALID_BUMPS.has(bumpType)) {
        throw new Error(`Invalid bump type '${bumpType}'. Expected patch, minor, major, or none.`);
    }
    const match = String(version || '').trim().match(/^(\d+)\.(\d+)\.(\d+)$/);
    if (!match) {
        throw new Error(`Invalid semantic version '${version}'. Expected MAJOR.MINOR.PATCH.`);
    }
    const major = Number(match[1]);
    const minor = Number(match[2]);
    const patch = Number(match[3]);

    if (bumpType === 'none') return `${major}.${minor}.${patch}`;
    if (bumpType === 'major') return `${major + 1}.0.0`;
    if (bumpType === 'minor') return `${major}.${minor + 1}.0`;
    return `${major}.${minor}.${patch + 1}`;
}

/**
 * Inserts or appends a release entry into Keep-a-Changelog formatted markdown.
 * @param {string} existingMarkdown
 * @param {string} version
 * @param {string} dateStr - YYYY-MM-DD
 * @param {string} [summaryText]
 * @returns {string}
 */
function updateChangelogContent(existingMarkdown, version, dateStr, summaryText) {
    const cleanSummary = String(summaryText || '').trim() || `Release v${version}`;
    const bullet = `- ${cleanSummary}`;
    const baseHeader = [
        '# Changelog',
        '',
        'All notable changes to the Crisis Wargame platform are documented in this file.',
        '',
        'The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),',
        'and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).'
    ].join('\n');

    const source = (existingMarkdown && existingMarkdown.trim()) ? existingMarkdown.replace(/\r\n/g, '\n') : `${baseHeader}\n`;
    const heading = `## [${version}] - ${dateStr}`;
    const existingIdx = source.indexOf(heading);

    if (existingIdx !== -1) {
        const afterHeadingIdx = existingIdx + heading.length;
        const nextSectionRel = source.slice(afterHeadingIdx).search(/\n## \[/);
        const sectionEnd = nextSectionRel === -1 ? source.length : afterHeadingIdx + nextSectionRel;
        const sectionBody = source.slice(afterHeadingIdx, sectionEnd);
        const subHeadingMatch = sectionBody.match(/\n### [^\n]+\n/);

        if (subHeadingMatch) {
            const insertAt = afterHeadingIdx + subHeadingMatch.index + subHeadingMatch[0].length;
            return `${source.slice(0, insertAt)}${bullet}\n${source.slice(insertAt)}`;
        }
        const trimmedBody = sectionBody.replace(/\s+$/, '');
        const updatedBody = trimmedBody ? `${trimmedBody}\n${bullet}\n` : `\n\n${bullet}\n`;
        const tail = source.slice(sectionEnd);
        return `${source.slice(0, afterHeadingIdx)}${updatedBody}${tail ? `\n${tail.replace(/^\n+/, '')}` : ''}`;
    }

    const newSection = `${heading}\n\n${bullet}\n`;
    const firstReleaseMatch = source.match(/\n## \[/);
    if (firstReleaseMatch) {
        const insertAt = firstReleaseMatch.index + 1;
        return `${source.slice(0, insertAt)}${newSection}\n${source.slice(insertAt)}`;
    }
    return `${source.replace(/\s+$/, '')}\n\n${newSection}`;
}

/**
 * Applies a release bump across package.json, package-lock.json, src/version.json, and CHANGELOG.md.
 * @param {object} options
 * @param {string} [options.rootDir]
 * @param {'patch'|'minor'|'major'|'none'} options.bumpType
 * @param {string} [options.summary]
 * @param {string} [options.nowIso]
 * @returns {{ previousVersion: string, version: string, releasedAt: string, filesChanged: string[] }}
 */
function applyRelease({
    rootDir = path.join(__dirname, '..'),
    bumpType,
    summary = '',
    nowIso = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z')
}) {
    if (!VALID_BUMPS.has(bumpType)) {
        throw new Error(`Invalid bump type '${bumpType}'. Expected patch, minor, major, or none.`);
    }

    const pkgPath = path.join(rootDir, 'package.json');
    const lockPath = path.join(rootDir, 'package-lock.json');
    const versionJsonPath = path.join(rootDir, 'src', 'version.json');
    const changelogPath = path.join(rootDir, 'CHANGELOG.md');

    const pkgRaw = fs.readFileSync(pkgPath, 'utf8');
    const pkgEol = pkgRaw.includes('\r\n') ? '\r\n' : '\n';
    const pkg = JSON.parse(pkgRaw);
    const previousVersion = pkg.version;
    const nextVersion = bumpSemver(previousVersion, bumpType);
    const filesChanged = [];

    fs.mkdirSync(path.dirname(versionJsonPath), { recursive: true });
    fs.writeFileSync(
        versionJsonPath,
        `${JSON.stringify({ version: nextVersion, releasedAt: nowIso }, null, 2)}\n`,
        'utf8'
    );
    filesChanged.push('src/version.json');

    if (bumpType !== 'none') {
        pkg.version = nextVersion;
        fs.writeFileSync(pkgPath, `${JSON.stringify(pkg, null, 2).replace(/\n/g, pkgEol)}${pkgEol}`, 'utf8');
        filesChanged.push('package.json');

        if (fs.existsSync(lockPath)) {
            const lockRaw = fs.readFileSync(lockPath, 'utf8');
            const lockEol = lockRaw.includes('\r\n') ? '\r\n' : '\n';
            const lock = JSON.parse(lockRaw);
            lock.version = nextVersion;
            if (lock.packages && lock.packages['']) {
                lock.packages[''].version = nextVersion;
            }
            fs.writeFileSync(lockPath, `${JSON.stringify(lock, null, 2).replace(/\n/g, lockEol)}${lockEol}`, 'utf8');
            filesChanged.push('package-lock.json');
        }

        const existingChangelog = fs.existsSync(changelogPath) ? fs.readFileSync(changelogPath, 'utf8') : '';
        const dateStr = nowIso.slice(0, 10);
        const nextChangelog = updateChangelogContent(existingChangelog, nextVersion, dateStr, summary);
        fs.writeFileSync(changelogPath, nextChangelog, 'utf8');
        filesChanged.push('CHANGELOG.md');
    }

    return { previousVersion, version: nextVersion, releasedAt: nowIso, filesChanged };
}

function askQuestion(rl, question) {
    return new Promise((resolve) => rl.question(question, (ans) => resolve(ans.trim())));
}

async function promptReleaseInteractive(currentVersion) {
    const rl = readline.createInterface({ input: process.stdin, output: process.stderr });
    try {
        process.stderr.write(`\nCurrent version: v${currentVersion}\n`);
        process.stderr.write(`  [1] patch  (${bumpSemver(currentVersion, 'patch')}) [default]\n`);
        process.stderr.write(`  [2] minor  (${bumpSemver(currentVersion, 'minor')}) - point release\n`);
        process.stderr.write(`  [3] major  (${bumpSemver(currentVersion, 'major')}) - major release\n`);
        process.stderr.write(`  [4] none   (${currentVersion}) - refresh build date/time only\n`);
        const choice = (await askQuestion(rl, 'Select release type [1-4]: ')).toLowerCase();

        const map = { '': 'patch', '1': 'patch', patch: 'patch', '2': 'minor', minor: 'minor', '3': 'major', major: 'major', '4': 'none', none: 'none' };
        const bumpType = map[choice];
        if (!bumpType) {
            throw new Error(`Unrecognized release choice '${choice}'.`);
        }

        let summary = '';
        if (bumpType !== 'none') {
            summary = await askQuestion(rl, 'Changelog summary (optional): ');
        }
        return { bumpType, summary };
    } finally {
        rl.close();
    }
}

async function main() {
    const args = process.argv.slice(2);
    const flags = new Set(args.filter((a) => a.startsWith('--')));
    const positional = args.filter((a) => !a.startsWith('--'));
    const rootDir = path.join(__dirname, '..');

    let bumpType = positional[0] ? positional[0].toLowerCase() : '';
    let summary = positional.slice(1).join(' ');

    if (!bumpType) {
        if (!process.stdin.isTTY) {
            throw new Error('Usage: node scripts/release.js <patch|minor|major|none> [summary...] [--stage] [--commit] [--tag]');
        }
        const pkg = JSON.parse(fs.readFileSync(path.join(rootDir, 'package.json'), 'utf8'));
        const prompted = await promptReleaseInteractive(pkg.version);
        bumpType = prompted.bumpType;
        summary = prompted.summary;
    }

    const result = applyRelease({ rootDir, bumpType, summary });
    process.stdout.write(`Updated version: v${result.previousVersion} -> v${result.version} (${result.releasedAt})\n`);
    process.stdout.write(`Modified: ${result.filesChanged.join(', ')}\n`);

    if (flags.has('--stage') || flags.has('--commit')) {
        execFileSync('git', ['add', ...result.filesChanged], { cwd: rootDir, stdio: 'inherit' });
    }
    if (flags.has('--commit')) {
        const msg = bumpType === 'none'
            ? `Refresh release metadata (${result.releasedAt})`
            : `Release v${result.version}${summary ? `: ${summary}` : ''}`;
        execFileSync('git', ['commit', '--no-verify', '-m', msg], { cwd: rootDir, stdio: 'inherit' });
    }
    if (flags.has('--tag') && bumpType !== 'none') {
        execFileSync('git', ['tag', `v${result.version}`], { cwd: rootDir, stdio: 'inherit' });
    }
}

if (require.main === module) {
    main().catch((err) => {
        console.error(err.message);
        process.exit(1);
    });
}

module.exports = {
    bumpSemver,
    updateChangelogContent,
    applyRelease
};
