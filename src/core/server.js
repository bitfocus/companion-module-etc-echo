import dgram from 'node:dgram'
import { InstanceStatus } from '@companion-module/base'
import { setOff, setPreset, setActiveSequence, setZone } from './state.js'

/** Parse int and shift to 0-based for state */
const toIdx = (v) => {
	const n = parseInt(v, 10)
	if (Number.isNaN(n)) return -1
	return Math.max(0, n - 1)
}

/** Process a single incoming UDP message */
export function handleMessage(data, { echoData, log, setVariableValues, checkFeedbacks }) {
	let m
	let spNum

	if (data.includes('E>zone int:')) {
		for (const chunk of data.split('E>zone int: ').slice(1)) {
			const [sp, zn, int] = chunk.split(',').map((s) => parseInt(s, 10))
			if (Number.isNaN(sp) || Number.isNaN(zn) || Number.isNaN(int)) {
				log('warn', `Bad zone data received: ${chunk}`)
				continue
			}

			if (!setZone(echoData, toIdx(sp), toIdx(zn), int & 0xff)) {
				log('warn', `Bad zone data received: ${chunk}`)
			}
		}
		checkFeedbacks()
		log('debug', 'Zone intensity data received')
	} else if ((m = data.match(/^E>pst act:\s*(\d+),\s*(\d+)\s*$/))) {
		const spIdx = toIdx(m[1])
		const preset = parseInt(m[2].trim(), 10)
		spNum = parseInt(m[1], 10)
		if (setPreset(echoData, spIdx, preset)) {
			setVariableValues({ [`space${spNum}_preset`]: preset === 255 ? -1 : preset })
			checkFeedbacks()
			log('debug', `Preset data received: space ${spIdx}, preset ${preset}`)
		} else {
			log('warn', `Bad preset data received: ${data}`)
		}
	} else if ((m = data.match(/^E>space off:\s*(\d+),\s*(\d)\s*$/))) {
		const spIdx = toIdx(m[1])
		const off = m[2] === '1' ? 1 : 0
		spNum = parseInt(m[1], 10)
		if (setOff(echoData, spIdx, off)) {
			setVariableValues({ [`space${spNum}_off`]: off })
			checkFeedbacks()
			log('debug', `Space off data received: space ${spIdx}, off ${off}`)
		}
	} else if ((m = data.match(/^E>seq act:\s*(\d+),\s*(\d+)\s*$/))) {
		spNum = parseInt(m[1], 10)
		const spIdx = toIdx(m[1])
		const seq = parseInt(m[2], 10)
		if (setActiveSequence(echoData, spIdx, seq)) {
			setVariableValues({ [`space${spNum}_sequence`]: seq })
			checkFeedbacks()
			log('debug', `Sequence data received: space ${spNum}, status ${seq}`)
		} else {
			log('warn', `Bad sequence active data received: ${data}`)
		}
	} else if (data.startsWith('E>lok:')) {
		log('debug', 'Sync data received')
	} else {
		log('info', `Unexpected UDP data received: ${data}`)
	}
}

export function createUDPServer(self) {
	const socket = dgram.createSocket({ type: 'udp4', reuseAddr: true })
	socket.bind({ port: self.config.serverport, address: self.config.selfIP })

	socket.on('error', (err) => {
		self.updateStatus(InstanceStatus.ConnectionFailure, err.message)
		self.log('error', 'Network error: ' + err.message)
		socket.close()
		self.udp = undefined
	})

	socket.on('listening', () => {
		self.updateStatus(InstanceStatus.Ok)
		self.log('info', 'Listening for UDP packets on ' + self.config.serverport)
	})

	socket.on('message', (msg) => {
		handleMessage(msg.toString(), {
			echoData: self.EchoData,
			log: (level, message) => self.log(level, message),
			setVariableValues: (vals) => self.setVariableValues(vals),
			checkFeedbacks: () => self.checkFeedbacks(),
		})
	})

	return socket
}
