## ETC Echo

This module works with ETC's [Echo Integration Interface](https://www.etcconnect.com/Products/Architectural-Systems/Echo/Interfaces/Echo-Integration-Interface/Features.aspx?LangType=1033) (EII) to control architectural and building lighting.

### Connection settings

- **Target IP**: the IP address of the Echo Integration Interface
- **Network Interface**: the network connection of the Companion computer that reaches the interface
- **Send Port**: the UDP port the interface listens on (default 4703)
- **Listen Port**: the UDP port entered under Subscriptions on the interface (default 4703)
- **Default Fade Time**: the fade time in seconds used by the ready-made preset buttons

### What you can do

- Activate presets, turn a space off, activate and deactivate sequences, set zone intensities
- Show the active preset, the space off status and zone intensities on buttons
- Use the Sync action to read the current values. Check "Get values for all spaces" to return values for all spaces at once

### Getting Started

The EII must be configured to talk to the device Companion is running on in order to recieve feedback.

On the device, go to Setup > Interface Config > Subscriptions and enter the following under one of the subscriber entries:

- The IP address of the computer Companion is running on
- `04703` for the UDP port
- Change the EOM setting to `CR`

Once the module has connected and commands are being sent successfully, set up a trigger to get sync data every five seconds. This is highly recommended if the Echo system has multiple control stations or keypads.

In Companion, go to Triggers > Add Trigger and fill out the following:

- Events: Time Interval (5 seconds)
- Actions: `<etc-echo>` > Sync
