import { describe, it, beforeEach } from 'node:test'
import assert from 'node:assert'
import { createEchoState, getZone, getActiveSequence, getOff, getPreset } from '../src/core/state.js'
import { handleMessage } from '../src/core/server.js'

function makeContext() {
	const logs = []
	const variables = {}
	let feedbacksChecked = false

	return {
		echoData: createEchoState(),
		logs,
		variables,
		get feedbacksChecked() {
			return feedbacksChecked
		},

		log(level, message) {
			logs.push({ level, message })
		},
		setVariableValues(vals) {
			Object.assign(variables, vals)
		},
		checkFeedbacks() {
			feedbacksChecked = true
		},
	}
}

describe('handleMessage', () => {
	let ctx

	beforeEach(() => {
		ctx = makeContext()
	})

	it('parses zone intensity', () => {
		handleMessage('E>zone int: 1,2,128\r\n', ctx)
		assert.strictEqual(getZone(ctx.echoData, 0, 1), 128)
		assert.strictEqual(ctx.feedbacksChecked, true)
		assert.ok(
			ctx.logs.some((l) => l.level === 'debug'),
			'expected a warning log',
		)
	})

	it('parses preset active', () => {
		handleMessage('E>pst act: 3, 7\r\n', ctx)
		assert.strictEqual(getPreset(ctx.echoData, 2), 7)
		assert.deepStrictEqual(ctx.variables, { space3_preset: 7 })
	})

	it('accepts preset 255 as none active', () => {
		handleMessage('E>pst act: 1, 255\r\n', ctx)
		assert.strictEqual(getPreset(ctx.echoData, 0), 255)
	})

	it('parses space off', () => {
		handleMessage('E>space off: 5,1\r\n', ctx)
		assert.strictEqual(getOff(ctx.echoData, 4), 1)
		assert.deepStrictEqual(ctx.variables, { space5_off: 1 })
	})

	it('parses active sequence', () => {
		handleMessage('E>seq act: 2, 3\r\n', ctx)
		assert.strictEqual(getActiveSequence(ctx.echoData, 1), 3)
		assert.deepStrictEqual(ctx.variables, { space2_sequence: 3 })
	})

	it('sets sequence to 0 (none active)', () => {
		handleMessage('E>seq act: 1, 0\r\n', ctx)
		assert.strictEqual(getActiveSequence(ctx.echoData, 0), 0)
	})

	it('warns on bad zone data but does not crash', () => {
		handleMessage('E>zone int: 99,1,50\r\n', ctx)
		assert.ok(
			ctx.logs.some((l) => l.level === 'warn'),
			'expected a warning log',
		)
		assert.strictEqual(ctx.feedbacksChecked, true) // still updates feedbacks for valid chunks
	})

	it('warns on unexpected data', () => {
		handleMessage('E>totally unknown\r\n', ctx)
		assert.ok(
			ctx.logs.some((l) => l.message.includes('Unexpected')),
			'expected a warning log',
		)
	})

	it('stores preset 16', () => {
		handleMessage('E>pst act: 1, 16\r\n', ctx)
		assert.strictEqual(getPreset(ctx.echoData, 0), 16)
		assert.deepStrictEqual(ctx.variables, { space1_preset: 16 })
	})

	it('stores 255 as a sentinel in state but exposes -1 to variables', () => {
		handleMessage('E>pst act: 1, 255\r\n', ctx)
		assert.strictEqual(getPreset(ctx.echoData, 0), 255)
		assert.deepStrictEqual(ctx.variables, { space1_preset: -1 })
	})

	it('skips zone chunks with missing fields', () => {
		handleMessage('E>zone int: 1,,50\r\n', ctx)
		assert.strictEqual(getZone(ctx.echoData, 0, 0), 0) // must NOT be overwritten
		assert.ok(ctx.logs.some((l) => l.level === 'warn'))
	})
})
