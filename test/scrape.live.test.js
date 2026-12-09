import test from 'node:test'
import assert from 'node:assert/strict'
import {scrapeTopicListing, scrapeTopicDetail} from '../lib/client.js'

const runLive = process.env.TILDES_LIVE_TEST === '1'

test(
    'scrapeTopicListing returns frontpage topics from tildes.net',
    {skip: !runLive},
    async () => {
        const {topics} = await scrapeTopicListing('', {order: 'activity', limit: 3})
        assert.ok(topics.length >= 1)
        assert.ok(topics[0].id)
        assert.ok(topics[0].title)
        assert.ok(topics[0].comments_url)
    },
)

test(
    'scrapeTopicDetail returns topic + comments',
    {skip: !runLive},
    async () => {
        const {topics} = await scrapeTopicListing('tech', {order: 'activity', limit: 5})
        assert.ok(topics.length >= 1)
        const sample = topics[0]
        const {group, slug} = (() => {
            const path = sample.comments_url.replace(/^https?:\/\/[^/]+/, '')
            const parts = path.split('/').filter(Boolean)
            return {group: parts[0]?.replace(/^~/, ''), slug: parts[2]}
        })()
        const detail = await scrapeTopicDetail(sample.id, {group, slug})
        assert.equal(detail.topic.id, sample.id)
        assert.ok(detail.topic.title)
        assert.ok(Array.isArray(detail.comments))
    },
)
