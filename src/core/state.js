// export interface EchoState {
// 	zones: Uint8Array;
// 	sequences: Uint8Array;
// 	presets: Uint8Array;
// 	isOff: Uint8Array;
// }

export function createEchoState() {
	return {
		zones: new Uint8Array(16 * 16),
		sequences: new Uint8Array(16),
		presets: new Uint8Array(16),
		isOff: new Uint8Array(16).fill(1),
	}
}

export function setZone(state, space, zone, int) {
	if (space < 0 || space > 16 || zone < 0 || zone > 16 || int < 0 || int > 255 || !Number.isInteger(int)) {
		return false
	}

	state.zones[(space << 4) + zone] = int
	return true
}

export function getZone(state, space, zone) {
	if (space < 0 || space > 16 || zone < 0 || zone > 16) {
		return false
	}

	return state.zones[(space << 4) + zone]
}

/** Echo sends back which sequence is active, 0 means none */
export function setActiveSequence(state, space, seq) {
	if (space < 0 || space > 16 || seq < 0 || seq > 4) {
		return false
	}

	state.sequences[space] = seq
	return true
}

export function getActiveSequence(state, space) {
	if (space < 0 || space > 16) {
		return false
	}

	return state.sequences[space]
}

export function setOff(state, space, offStatus) {
	if (space < 0 || space > 16) {
		return false
	}

	state.isOff[space] = offStatus
	return true
}

export function getOff(state, space) {
	if (space < 0 || space > 16) {
		return false
	}

	return state.isOff[space]
}

export function setPreset(state, space, preset) {
	if (space < 0 || space > 16) return false
	if (preset === 255) {
		// Echo replies with 255 when a valid preset isn't active. 0 is a valid preset.
		state.presets[space] = 255
		return true
	}
	if (!Number.isInteger(preset) || preset < 0 || preset > 16) return false
	state.presets[space] = preset
	return true
}

export function getPreset(state, space) {
	if (space < 0 || space > 16) {
		return false
	}

	return state.presets[space]
}
