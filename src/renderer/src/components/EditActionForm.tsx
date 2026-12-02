import { Dispatch, SetStateAction } from 'react'
import { IoIosArrowDropdownCircle } from 'react-icons/io'

interface DeckboardButton {
  id: string
  number: string
  name: string
}

interface EditActionFormProps {
  buttons: DeckboardButton[]
  selectedButton: DeckboardButton | null
  setSelectedButton: Dispatch<SetStateAction<DeckboardButton | null>>
}

function EditActionForm({ buttons, selectedButton, setSelectedButton }: EditActionFormProps) {
  return (
    <section className="flex bg-s-gray w-full gap-12 rounded-xl p-4" hidden={!selectedButton}>
      <form className="flex flex-col gap-8 w-full">
        <div className="flex flex-col gap-6">
          <div className="flex gap-6">
            <label className="flex flex-col gap-2 w-full">
              <span className="text-lg font-bold">Action Name</span>
              <input
                type="text"
                placeholder="Open Chrome"
                className="rounded-xl py-2 px-4 pr-10 bg-s-gray-2"
                required
              />
            </label>

            <label className="w-full flex flex-col gap-2">
              <span className="text-lg font-bold">Action Type</span>
              <div className="relative">
                <select
                  required
                  className="w-full bg-s-gray-2 px-4 py-2 text-base rounded-xl flex justify-between outline-none appearance-none pr-10"
                >
                  <option value="">Test</option>
                </select>

                <IoIosArrowDropdownCircle className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none size-4" />
              </div>
            </label>
          </div>

          <label className="flex flex-col gap-2">
            <span className="text-lg font-bold">Action Value</span>
            <input
              type="text"
              placeholder="C://../../Chrome.lnk"
              className="rounded-xl py-2 px-4 pr-10 bg-s-gray-2"
              required
            />
          </label>
        </div>

        <div className="flex gap-8 font-bold">
          <button type="submit" className="w-full bg-s-purple rounded-xl py-2 cursor-pointer">
            Save
          </button>
          <button
            type="submit"
            className="w-full border border-s-white rounded-xl py-2 cursor-pointer"
            onClick={() => setSelectedButton(null)}
          >
            Cancel
          </button>
        </div>
      </form>

      <div className="flex flex-col gap-2">
        <span className="font-bold text-lg">Editing</span>
        <div className="flex flex-wrap gap-3 w-33">
          {buttons.map((button) => (
            <button
              key={button.id}
              className={`size-6 rounded-sm ${button.id === selectedButton?.id ? 'bg-s-green' : 'cursor-pointer bg-s-gray-2'}`}
              onClick={() => button.id !== selectedButton?.id && setSelectedButton(button)}
            />
          ))}
        </div>
      </div>
    </section>
  )
}

export default EditActionForm
