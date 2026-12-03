import { InstanceBase, InstanceStatus, runEntrypoint } from '@companion-module/base'
import { configFields } from './src/config.js'
import { upgradeScripts } from './src/upgrades.js'
import { UpdateActions } from './src/actions.js'
import { UpdateFeedbacks } from './src/feedbacks.js'
import { UpdateVariableDefinitions } from './src/variables.js'
import { UpdatePresetDefinitions } from './src/presets.js'
import { createUDPServer } from './src/core/server.js'
import { createEchoState } from './src/core/state.js'
import { connect, disconnect } from './src/core/logging.js'

class ModuleInstance extends InstanceBase {
	constructor(internal) {
		super(internal)
	}

	async init(config) {
		// The following runs when the module is opened for the first time or when the config is changed
		this.config = config

		await this.configUpdated(config)

		this.updateStatus(InstanceStatus.Ok)

		this.updateActions() // export actions
		this.updateFeedbacks() // export feedbacks
		this.updateVariableDefinitions() // export variable definitions
		this.updatePresetDefinitions()
	}

	// When module gets deleted or deactivated
	async destroy() {
		if (this.udp) {
			this.udp.close()
			delete this.udp
		} else {
			this.updateStatus(InstanceStatus.Disconnected)
		}

		disconnect()

		this.log('debug', 'destroy')
	}

	async configUpdated(config) {
		await this.destroy()

		this.config = config

		// Logging without event emits or overusage of self
		connect((level, message) => {
			this.log(level, message)
		})

		// init state
		if (this.EchoData) {
			delete this.EchoData
		}
		this.EchoData = createEchoState()

		// create udp socket
		if (!this.config.host) {
			this.updateStatus(InstanceStatus.BadConfig)
		} else {
			this.updateStatus(InstanceStatus.Connecting)
			this.udp = createUDPServer(this)
		}
	}

	// Return config fields for web config
	getConfigFields() {
		return configFields
	}

	updateActions() {
		UpdateActions(this)
	}

	updateFeedbacks() {
		UpdateFeedbacks(this)
	}

	updateVariableDefinitions() {
		UpdateVariableDefinitions(this)
	}

	updatePresetDefinitions() {
		UpdatePresetDefinitions(this)
	}
}

runEntrypoint(ModuleInstance, upgradeScripts)
