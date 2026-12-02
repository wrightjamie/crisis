const fs = require('fs');
const path = require('path');
const readline = require('readline');
const { execFileSync } = require('child_process');
const { bumpSemver, applyRelease } = require('./release');

function getCurrentBranch(rootDir) {
    try {
        return execFileSync('git', ['symbolic-ref', '--short', 'HEAD'], { cwd: rootDir, encoding: 'utf8' }).trim();
    } catch {
        return '';
    }
}

function getStagedFiles(rootDir) {
    try {
        const out = execFileSync('git', ['diff', '--cached', '--name-only'], { cwd: rootDir, encoding: 'utf8' });
        return out.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
    } catch {
        return [];
    }
}

function askStderr(rl, promptText) {
    return new Promise((resolve) => rl.question(promptText, (ans) => resolve(ans.trim())));
}

async function runInteractive(rootDir, currentVersion) {
    const rl = readline.createInterface({ input: process.stdin, output: process.stderr });
    try {
        process.stderr.write(`\n[Crisis Versioning] Committing to 'main' (current: v${currentVersion})\n`);
        process.stderr.write(`  [1] patch  -> v${bumpSemver(currentVersion, 'patch')} [default]\n`);
        process.stderr.write(`  [2] minor  -> v${bumpSemver(currentVersion, 'minor')} (point release)\n`);
        process.stderr.write(`  [3] major  -> v${bumpSemver(currentVersion, 'major')} (major release)\n`);
        process.stderr.write(`  [4] none   -> v${currentVersion} (refresh date/time only)\n`);
        process.stderr.write(`  [q] abort commit\n`);

        const answer = (await askStderr(rl, 'Choose version bump [1-4/q]: ')).toLowerCase();
        if (answer === 'q' || answer === 'quit' || answer === 'abort') {
            process.stderr.write('Commit aborted by version prompt.\n');
            process.exit(1);
        }

        const choiceMap = {
            '': 'patch',
            '1': 'patch',
            patch: 'patch',
            '2': 'minor',
            minor: 'minor',
            '3': 'major',
            major: 'major',
            '4': 'none',
            none: 'none'
        };

        const bumpType = choiceMap[answer];
        if (!bumpType) {
            process.stderr.write(`Invalid selection '${answer}'. Aborting commit.\n`);
            process.exit(1);
        }

        let summary = '';
        if (bumpType !== 'none') {
            summary = await askStderr(rl, 'Changelog summary (optional): ');
        }

        const result = applyRelease({ rootDir, bumpType, summary });
        execFileSync('git', ['add', ...result.filesChanged], { cwd: rootDir, stdio: 'inherit' });
        process.stderr.write(
            `[Crisis Versioning] Staged v${result.version} (${result.releasedAt}) -> ${result.filesChanged.join(', ')}\n`
        );
    } finally {
        rl.close();
    }
}

async function main() {
    const rootDir = path.join(__dirname, '..');
    const branch = getCurrentBranch(rootDir);
    if (branch !== 'main') {
        return;
    }

    const staged = getStagedFiles(rootDir);
    if (staged.includes('src/version.json')) {
        return;
    }

    const interactive = process.argv.includes('--interactive') && !process.env.CI;
    const pkg = JSON.parse(fs.readFileSync(path.join(rootDir, 'package.json'), 'utf8'));

    if (interactive) {
        await runInteractive(rootDir, pkg.version);
        return;
    }

    const result = applyRelease({ rootDir, bumpType: 'none' });
    execFileSync('git', ['add', ...result.filesChanged], { cwd: rootDir, stdio: 'inherit' });
    process.stderr.write(
        `[Crisis Versioning] Non-interactive commit on 'main': refreshed src/version.json (${result.releasedAt}) at v${result.version}.\n`
    );
}

main().catch((err) => {
    process.stderr.write(`[Crisis Versioning] Error: ${err.message}\n`);
    process.exit(1);
});
