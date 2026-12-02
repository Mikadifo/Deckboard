import { FiRefreshCw } from 'react-icons/fi'
import { IoIosArrowDropdownCircle } from 'react-icons/io'

interface SerialPortInfo {
  path: string
  manufacturer?: string
  vendorId?: string
  productId?: string
}

interface DeviceConnectionProps {
  ports: SerialPortInfo[]
  selectedPort: string
  connected: boolean
  loading: boolean
  error: string
  onPortChange: (port: string) => void
  onRefresh: () => void
  onConnect: () => void
  onDisconnect: () => void
}

function DeviceConnection({
  ports,
  selectedPort,
  connected,
  loading,
  error,
  onPortChange,
  onRefresh,
  onConnect,
  onDisconnect
}: DeviceConnectionProps): React.JSX.Element {
  return (
    <section className="bg-s-gray rounded-xl p-4 flex flex-col gap-8">
      <div className="flex flex-col gap-1">
        <h2 className="text-lg font-bold">Device connection</h2>
        <p className="text-base">Connect your device</p>
      </div>

      <div className="flex gap-3 w-full">
        <div className="relative w-full">
          <select
            value={selectedPort}
            onChange={(event) => onPortChange(event.target.value)}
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
          onClick={onRefresh}
          className="rounded-xl p-3 bg-s-gray-2 cursor-pointer"
          title="Refresh ports"
        >
          <FiRefreshCw className="size-4" />
        </button>

        {connected ? (
          <button
            onClick={onDisconnect}
            disabled={loading}
            className="w-fit flex bg-s-red rounded-xl font-bold text-base py-2 px-3 cursor-pointer"
          >
            Disconnect
          </button>
        ) : (
          <button
            type="button"
            onClick={onConnect}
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
  )
}

export default DeviceConnection
