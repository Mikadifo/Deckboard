import { useCallback, useEffect, useState } from 'react'
import Footer from './components/Footer'
import Header from './components/Header'
import DeviceConnection from './components/DeviceConnection'
import Deckboard from './components/Deckboard'

interface SerialPortInfo {
  path: string
  manufacturer?: string
  vendorId?: string
  productId?: string
}

const BUTTONS = [
  { id: 'BUTTON_1', number: '01', name: 'Button 1', action: 'Unassigned' },
  { id: 'BUTTON_2', number: '02', name: 'Button 2', action: 'Unassigned' },
  { id: 'BUTTON_3', number: '03', name: 'Button 3', action: 'Unassigned' },
  { id: 'BUTTON_4', number: '04', name: 'Button 4', action: 'Unassigned' },
  { id: 'BUTTON_5', number: '04', name: 'Button 4', action: 'Unassigned' },
  { id: 'BUTTON_6', number: '04', name: 'Button 4', action: 'Unassigned' },
  { id: 'BUTTON_7', number: '04', name: 'Button 4', action: 'Unassigned' },
  { id: 'BUTTON_8', number: '04', name: 'Button 4', action: 'Unassigned' }
]

interface ButtonAction {
  type: 'none' | 'open-url' | 'launch-app' | 'type-text' | 'play-sound' | 'run-command'
  label: string
  value: string
  process?: string
}

function App(): React.JSX.Element {
  const [ports, setPorts] = useState<SerialPortInfo[]>([])
  const [selectedPort, setSelectedPort] = useState('')
  const [connected, setConnected] = useState(false)
  const [activeButton, setActiveButton] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [actions, setActions] = useState<Record<string, ButtonAction>>({})

  const refreshPorts = useCallback(async () => {
    try {
      const devices = await window.api.serial.list()
      setPorts(devices)

      setSelectedPort((current) => {
        if (current && devices.some((port) => port.path === current)) return current
        return devices[0]?.path ?? ''
      })
    } catch (err) {
      setError(String(err))
    }
  }, [])

  useEffect(() => {
    void refreshPorts()

    void window.api.actions
      .get()
      .then((config) => {
        setActions(config.actions)
      })
      .catch((err) => {
        setError(String(err))
      })

    const unsubscribeButton = window.api.serial.onButtonPressed((button) => {
      setActiveButton(button)

      window.setTimeout(() => {
        setActiveButton((current) => (current === button ? '' : current))
      }, 250)
    })

    const unsubscribeStatus = window.api.serial.onStatusChanged((status) => {
      setConnected(status === 'connected')
      if (status === 'disconnected') setActiveButton('')
    })

    const unsubscribeError = window.api.serial.onError((message) => {
      setError(message)
      setConnected(false)
    })

    return () => {
      unsubscribeButton()
      unsubscribeStatus()
      unsubscribeError()
    }
  }, [refreshPorts])

  const handleConnect = async () => {
    if (!selectedPort) return

    setLoading(true)
    setError('')

    try {
      await window.api.serial.connect(selectedPort)
      setConnected(true)
    } catch (err) {
      setError(String(err))
      setConnected(false)
    } finally {
      setLoading(false)
    }
  }

  const handleDisconnect = async () => {
    setLoading(true)
    setError('')

    try {
      await window.api.serial.disconnect()
      setConnected(false)
      setActiveButton('')
    } catch (err) {
      setError(String(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="min-h-screen bg-s-black p-16 text-s-white flex flex-col gap-16">
      <Header connected={connected} />

      <div className="w-full h-px bg-s-gray rounded-full" />

      <DeviceConnection
        ports={ports}
        selectedPort={selectedPort}
        connected={connected}
        loading={loading}
        error={error}
        onPortChange={setSelectedPort}
        onRefresh={() => void refreshPorts()}
        onConnect={() => void handleConnect()}
        onDisconnect={() => void handleDisconnect()}
      />

      <Deckboard
        buttons={BUTTONS}
        activeButton={activeButton}
        actions={actions}
        setActions={setActions}
      />

      <div className="w-full h-px bg-s-gray rounded-full" />

      <Footer />
    </main>
  )
}

export default App
