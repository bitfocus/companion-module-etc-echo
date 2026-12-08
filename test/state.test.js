import { beforeEach, describe, it } from 'node:test'
import assert from 'node:assert'
import { createEchoState, getZone, setActiveSequence, setZone } from '../src/core/state.js'

describe('state', () => {
	let state

	beforeEach(() => {
		state = createEchoState()
	})

	it('stores and retrieves zone intensity', () => {
		setZone(state, 0, 5, 128)
		assert.strictEqual(getZone(state, 0, 5), 128)
	})

	it('returns zero for untouched zones', () => {
		assert.strictEqual(getZone(state, 0, 5), 0)
	})

	it('rejects out-of-range space', () => {
		assert.strictEqual(setZone(state, 99, 1, 100), false)
	})

	it('rejects out-of-range sequence', () => {
		assert.strictEqual(setActiveSequence(state, 0, 99), false)
	})
})
