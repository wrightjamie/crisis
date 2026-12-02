const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');

const { getVersionInfo } = require('./version-info');
const { bumpSemver, updateChangelogContent, applyRelease } = require('../scripts/release');

function runTests() {
    console.log('Running Version Info & Release unit tests...');

    // 1. bumpSemver
    assert.strictEqual(bumpSemver('1.0.0', 'patch'), '1.0.1');
    assert.strictEqual(bumpSemver('1.2.3', 'minor'), '1.3.0');
    assert.strictEqual(bumpSemver('1.2.3', 'major'), '2.0.0');
    assert.strictEqual(bumpSemver('1.2.3', 'none'), '1.2.3');
    assert.throws(() => bumpSemver('1.0.0', 'bogus'), /Invalid bump type/);
    assert.throws(() => bumpSemver('1.0', 'patch'), /Invalid semantic version/);

    // 2. updateChangelogContent (new section + append to existing section)
    const initialChangelog = [
        '# Changelog',
        '',
        '## [1.0.0] - 2026-12-01',
        '',
        '- Initial baseline'
    ].join('\n');

    const withNewRelease = updateChangelogContent(initialChangelog, '1.1.0', '2026-12-02', 'Add UI version stamp');
    assert(withNewRelease.includes('## [1.1.0] - 2026-12-02\n\n- Add UI version stamp'));
    assert(withNewRelease.indexOf('## [1.1.0]') < withNewRelease.indexOf('## [1.0.0]'));

    const appendedSameRelease = updateChangelogContent(withNewRelease, '1.1.0', '2026-12-02', 'Add git hooks');
    assert.strictEqual(appendedSameRelease.match(/## \[1\.1\.0\] - 2026-12-02/g).length, 1);
    assert(appendedSameRelease.includes('- Add UI version stamp\n- Add git hooks'));

    // 3. applyRelease + getVersionInfo in isolated temp directory
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'crisis-ver-test-'));
    try {
        fs.writeFileSync(
            path.join(tempDir, 'package.json'),
            `${JSON.stringify({ name: 'crisis-test', version: '1.0.0' }, null, 2)}\n`,
            'utf8'
        );
        fs.writeFileSync(
            path.join(tempDir, 'package-lock.json'),
            `${JSON.stringify({ name: 'crisis-test', version: '1.0.0', packages: { '': { name: 'crisis-test', version: '1.0.0' } } }, null, 2)}\n`,
            'utf8'
        );

        const release1 = applyRelease({
            rootDir: tempDir,
            bumpType: 'minor',
            summary: 'Point release feature',
            nowIso: '2026-12-02T22:15:00Z'
        });

        assert.strictEqual(release1.previousVersion, '1.0.0');
        assert.strictEqual(release1.version, '1.1.0');
        assert.deepStrictEqual(release1.filesChanged.sort(), ['CHANGELOG.md', 'package-lock.json', 'package.json', 'src/version.json']);

        const updatedPkg = JSON.parse(fs.readFileSync(path.join(tempDir, 'package.json'), 'utf8'));
        const updatedLock = JSON.parse(fs.readFileSync(path.join(tempDir, 'package-lock.json'), 'utf8'));
        assert.strictEqual(updatedPkg.version, '1.1.0');
        assert.strictEqual(updatedLock.version, '1.1.0');
        assert.strictEqual(updatedLock.packages[''].version, '1.1.0');

        const info1 = getVersionInfo(tempDir);
        assert.deepStrictEqual(info1, {
            name: 'crisis-test',
            version: '1.1.0',
            releasedAt: '2026-12-02T22:15:00Z'
        });

        const releaseNone = applyRelease({
            rootDir: tempDir,
            bumpType: 'none',
            nowIso: '2026-12-02T22:30:00Z'
        });
        assert.strictEqual(releaseNone.version, '1.1.0');
        assert.deepStrictEqual(releaseNone.filesChanged, ['src/version.json']);
        assert.strictEqual(getVersionInfo(tempDir).releasedAt, '2026-12-02T22:30:00Z');
    } finally {
        fs.rmSync(tempDir, { recursive: true, force: true });
    }

    // 4. Real workspace root check
    const workspaceInfo = getVersionInfo();
    assert.strictEqual(workspaceInfo.name, 'crisis');
    assert(/^\d+\.\d+\.\d+$/.test(workspaceInfo.version));
    assert(workspaceInfo.releasedAt && !Number.isNaN(Date.parse(workspaceInfo.releasedAt)));

    console.log('✅ Version Info & Release unit tests passed successfully!');
}

runTests();
