interface HeaderProps {
  connected: boolean
}

function Header({ connected }: HeaderProps) {
  return (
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
  )
}

export default Header
