// This job has write permission. No dependencies or package lifecycle hooks.
import { readFileSync, writeFileSync, appendFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import assert from 'node:assert/strict'

const git = (...args) => execFileSync('git', args, {encoding: 'utf8'}).trim()
const read = f => readFileSync(f, 'utf8')
const files = ['frontend/package.json', 'frontend/package-lock.json', 'Cargo.toml', 'Cargo.lock']
const version = JSON.parse(read(files[0])).version
assert.match(version, /^\d+\.\d+\.\d+$/)
const [major, minor, patch] = version.split('.')
assert.ok(Number(patch) < 65535)
const next = [major, minor, Number(patch) + 1].join('.')

function prepare(file, pattern, count) {
  let matches = 0
  const source = read(file).replace(pattern, (_, prefix, old) => {
    assert.equal(old, version)
    matches++
    return prefix + next
  })
  assert.equal(matches, count)
  return source
}
const updated = [
  prepare(files[0], /^(  "version": ")([^"]+)/gm, 1),
  prepare(files[1], /(^  "version": "|^    "": \{\r?\n      "name": "scoop-gui",\r?\n      "version": ")([^"]+)/gm, 2),
  prepare(files[2], /(^\[workspace\.package\]\r?\nversion = ")([^"]+)/gm, 1),
  prepare(files[3], /(^name = "scoop-gui"\r?\nversion = ")([^"]+)/gm, 1),
]
assert.equal(git('rev-parse','HEAD'), process.env.GITHUB_SHA)
assert.equal(git('status','--porcelain'), '')
files.forEach((file,i) => writeFileSync(file,updated[i]))
git('add','--',...files)
git('-c','user.name=github-actions[bot]','-c','user.email=github-actions[bot]@users.noreply.github.com',
    'commit','-m','chore: 发布自动递增版本号到 v'+next)
git('push','origin','HEAD:master')
appendFileSync(process.env.GITHUB_OUTPUT,'version='+next+'\ncommit='+git('rev-parse','HEAD')+'\n')
