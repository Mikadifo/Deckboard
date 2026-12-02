import { BiSolidEdit } from 'react-icons/bi'

interface DeckboardButton {
  id: string
  number: string
  name: string
}

interface DeckboardProps {
  buttons: DeckboardButton[]
  activeButton: string
  actions: Record<string, { label: string }>
}

function Deckboard({ buttons, activeButton, actions }: DeckboardProps): React.JSX.Element {
  return (
    <section className="flex flex-col gap-12 justify-center items-center">
      <h2 className="text-2xl font-bold">Your Deckboard</h2>

      <div className="flex flex-wrap gap-12">
        {buttons.map((button) => {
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
  )
}

export default Deckboard
