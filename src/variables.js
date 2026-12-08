export function UpdateVariableDefinitions(self) {
	const vars = []

	for (let sp = 1; sp <= 16; sp++) {
		vars.push(
			{ variableId: `space${sp}_preset`, name: `Space ${sp} Active Preset` },
			{ variableId: `space${sp}_sequence`, name: `Space ${sp} Active Sequence` },
			{ variableId: `space${sp}_off`, name: `Space ${sp} Off Status` },
		)
	}

	self.setVariableDefinitions(vars)
}
