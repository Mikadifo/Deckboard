import { useCallback, useEffect, useState } from 'react'
import { BiSolidEdit } from 'react-icons/bi'
import { FiRefreshCw } from 'react-icons/fi'
import { IoIosArrowDropdownCircle } from 'react-icons/io'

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
  { id: 'BUTTON_4', number: '04', name: 'Button 4', action: 'Unassigned' }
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
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-5">
          <div className="flex size-16 items-center justify-center rounded-xl bg-s-purple text-3xl font-bold">
            B
          </div>
          <div className="flex flex-col gap-1">
            <h1 className="text-2xl font-bold">Deckboard</h1>
            <p className="text-base text-s-white opacity-65">Desktop controller</p>
          </div>
        </div>

        <div className="flex items-center gap-3 rounded-full bg-s-gray px-6 py-2">
          <span className={`size-3 rounded-full ${connected ? 'bg-s-green' : 'bg-s-red'}`} />
          <span>{connected ? 'Device connected' : 'Device disconnected'}</span>
        </div>
      </header>

      <div className="w-full h-px bg-s-gray rounded-full" />

      <section className="bg-s-gray rounded-xl p-4 flex flex-col gap-8">
        <div className="flex flex-col gap-1">
          <h2 className="text-lg font-bold">Device connection</h2>
          <p className="text-base">Connect your device</p>
        </div>

        <div className="flex gap-3 w-full">
          <div className="relative w-full">
            <select
              value={selectedPort}
              onChange={(event) => setSelectedPort(event.target.value)}
              disabled={connected || loading}
              className="w-full bg-s-gray-2 px-4 py-2 text-base rounded-xl flex justify-between outline-none appearance-none pr-10"
            >
              {ports.length === 0 && <option value="">No devices found</option>}

              {ports.map((port) => (
                <option key={port.path} value={port.path}>
                  {port.path}
                  {port.manufacturer ? ` — ${port.manufacturer}` : ''}
                </option>
              ))}
            </select>
            <IoIosArrowDropdownCircle className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none size-4" />
          </div>

          <button
            onClick={() => void refreshPorts()}
            className="rounded-xl p-3 bg-s-gray-2 cursor-pointer"
            title="Refresh ports"
          >
            <FiRefreshCw className="size-4" />
          </button>

          {connected ? (
            <button
              onClick={() => void handleDisconnect()}
              disabled={loading}
              className="w-fit flex bg-s-red rounded-xl font-bold text-base py-2 px-3 cursor-pointer"
            >
              Disconnect
            </button>
          ) : (
            <button
              onClick={() => void handleConnect()}
              disabled={!selectedPort || loading}
              className="w-fit flex bg-s-purple rounded-xl font-bold text-base py-2 px-3 cursor-pointer"
            >
              {loading ? 'Connecting...' : 'Connect'}
            </button>
          )}
        </div>

        {error && (
          <div className="mt-4 rounded-lg border border-red-500/20 bg-red-500/10 px-4 py-3 text-xs text-red-400">
            {error}
          </div>
        )}
      </section>

      <section className="flex flex-col gap-12 justify-center items-center">
        <h2 className="text-2xl font-bold">Your Deckboard</h2>

        <div className="flex flex-wrap gap-12">
          {BUTTONS.map((button) => {
            const active = activeButton === button.id

            return (
              <div
                key={button.id}
                className={`size-50 rounded-xl relative flex justify-center items-center p-3 ${
                  active ? 'scale-[0.985] bg-s-green text-s-gray' : 'bg-s-gray text-s-white'
                }`}
              >
                <button className="absolute top-3 right-3 cursor-pointer">
                  <BiSolidEdit />
                </button>

                <span className="font-bold">{actions[button.id]?.label ?? 'Undefined'}</span>
              </div>
            )
          })}
        </div>
      </section>

      <div className="w-full h-px bg-s-gray rounded-full" />

      <footer className="flex justify-between text-xs text-s-white opacity-40">
        <span>Deckboard v1.0.0</span>
        <span>
          Powered by <b>Mikadifo</b>
        </span>
      </footer>
    </main>
  )
}

export default App
