import dgram from 'node:dgram'
import { InstanceStatus } from '@companion-module/base'
import { setOff, setPreset, setActiveSequence, setZone } from './state.js'

/* Parse int and shift to 0-based for state */
const toIdx = (v) => Math.max(0, (parseInt(v, 10) || 1) - 1)

export function createUDPServer(self) {
	const socket = dgram.createSocket({ type: 'udp4', reuseAddr: true })
	socket.bind({ port: self.config.serverport, address: self.config.selfIP })

	socket.on('error', (err) => {
		self.updateStatus(InstanceStatus.ConnectionFailure, err.message)
		self.log('error', 'Network error: ' + err.message)

		socket.close()
	})

	// If we get data, thing should be good
	socket.on('listening', () => {
		self.updateStatus(InstanceStatus.Ok)
		self.log('info', 'Listening for UDP packets on ' + self.config.serverport)
	})

	// Call when data gets received
	socket.on('message', (msg) => {
		const data = msg.toString()
		let m

		if (data.includes('E>zone int:')) {
			for (const chunk of data.split('E>zone int: ').slice(1)) {
				const [sp, zn, int] = chunk.split(',').map((s) => parseInt(s, 10))
				if (!isNaN(sp)) {
					if (!setZone(self.EchoData, toIdx(sp), toIdx(zn), int & 0xff)) {
						self.log('warn', `Ignoring malformed zone data: ${chunk}`)
					} else {
						self.checkFeedbacks()
						self.log('debug', 'Zone intensity data received')
					}
				}
			}
		} else if ((m = data.match(/^E>pst act:\s*(\d+),\s*(.+?)\s*$/))) {
			if (!setPreset(self.EchoData, toIdx(m[1]), m[2].trim())) {
				self.log('warn', `Bad preset activation data received: ${data}`)
			} else {
				self.setVariableValues({ [`space${parseInt(m[1], 10)}_preset`]: parseInt(m[2], 10) })
				self.checkFeedbacks()
				self.log('debug', 'Preset data received')
			}
		} else if ((m = data.match(/^E>space off:\s*(\d+),\s*(\d)\s*$/))) {
			if (!setOff(self.EchoData, toIdx(m[1]), m[2] === '1' ? 1 : 0)) {
				self.log('warn', `Bad space off data received: ${data}`)
			} else {
				self.setVariableValues({ [`space${parseInt(m[1], 10)}_off`]: m[2] === '1' ? true : false })
				self.checkFeedbacks()
				self.log('debug', 'Space off data received')
			}
		} else if ((m = data.match(/^E>seq act:\s*(\d+),\s*(\d+)\s*$/))) {
			if (!setActiveSequence(self.EchoData, toIdx(m[1]), parseInt(m[2], 10))) {
				self.log('warn', `Bad sequence active data received: ${data}`)
			} else {
				self.setVariableValues({ [`space${parseInt(m[1], 10)}_sequence`]: parseInt(m[2]) })
				self.checkFeedbacks()
				self.log('debug', `Sequence data received: space ${toIdx(m[1])}, status ${parseInt(m[2])}`)
			}
		} else if (data.startsWith('E>lok:')) {
			self.log('debug', 'Sync data received')
		} else {
			self.log('info', `Unexpected UDP data received: ${data}`)
		}
	})
	return socket
}
