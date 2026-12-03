import { BiSolidEdit } from 'react-icons/bi'
import EditActionForm from './EditActionForm'
import { Dispatch, SetStateAction, useState } from 'react'
import { ButtonAction } from '@renderer/types/electron'

interface DeckboardButton {
  id: string
  number: string
  name: string
}

interface DeckboardProps {
  buttons: DeckboardButton[]
  activeButton: string
  actions: Record<string, ButtonAction>
  setActions: Dispatch<SetStateAction<Record<string, ButtonAction>>>
}

function Deckboard({
  buttons,
  activeButton,
  actions,
  setActions
}: DeckboardProps): React.JSX.Element {
  const [selectedButton, setSelectedButton] = useState<DeckboardButton | null>(null)

  return (
    <div className="flex flex-col justify-center items-center gap-16">
      <h2 className="text-2xl font-bold">Your Deckboard</h2>

      <section
        className="flex flex-col gap-12 justify-center items-center"
        hidden={!!selectedButton}
      >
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
                <button
                  className="absolute top-2 right-2 cursor-pointer hover:bg-s-gray-2 p-2 rounded-full"
                  onClick={() => setSelectedButton(button)}
                >
                  <BiSolidEdit />
                </button>

                <span className="font-bold">{actions[button.id]?.label ?? 'Undefined'}</span>
              </div>
            )
          })}
        </div>
      </section>

      <EditActionForm
        selectedButton={selectedButton}
        setSelectedButton={setSelectedButton}
        buttons={buttons}
        actions={actions}
        setActions={setActions}
      />
    </div>
  )
}

export default Deckboard
