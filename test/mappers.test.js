import test from 'node:test'
import assert from 'node:assert/strict'
import {normalizeGroup, parseCommentsUrl} from '../lib/mappers.js'

test('normalizeGroup strips ~ prefix', () => {
    assert.equal(normalizeGroup('~Tildes'), 'tildes')
    assert.equal(normalizeGroup('~/Tildes'), 'tildes')
})

test('parseCommentsUrl extracts group and slug', () => {
    const parsed = parseCommentsUrl('/~technology/topics/abc123.my-slug-here')
    assert.equal(parsed.group, 'technology')
    assert.equal(parsed.slug, 'abc123.my-slug-here')
})