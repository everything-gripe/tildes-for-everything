import test from 'node:test'
import assert from 'node:assert/strict'
import {normalizeGroup, parseCommentsUrl, htmlToMarkdown} from '../lib/mappers.js'

test('normalizeGroup strips ~ prefix', () => {
    assert.equal(normalizeGroup('~tech'), 'tech')
    assert.equal(normalizeGroup('~/games'), 'games')
    assert.equal(normalizeGroup('music'), 'music')
})

test('parseCommentsUrl handles /~group/id/slug paths', () => {
    const parsed = parseCommentsUrl('https://tildes.net/~tech/1x90/almost_internet_free_saturdays')
    assert.equal(parsed.group, 'tech')
    assert.equal(parsed.topicId, '1x90')
    assert.equal(parsed.slug, 'almost_internet_free_saturdays')
})

test('htmlToMarkdown converts basic markup', () => {
    assert.match(htmlToMarkdown('<p>Hello <strong>world</strong></p>'), /Hello/)
})
