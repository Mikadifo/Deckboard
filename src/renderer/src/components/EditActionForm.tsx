import { ButtonAction } from '@renderer/types/electron'
import { Dispatch, FormEvent, SetStateAction, useEffect, useState } from 'react'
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
  actions: Record<string, ButtonAction>
  setActions: Dispatch<SetStateAction<Record<string, ButtonAction>>>
}

function EditActionForm({
  buttons,
  selectedButton,
  setSelectedButton,
  actions,
  setActions
}: EditActionFormProps) {
  if (selectedButton === null) {
    return
  }

  const actionTypes = ['none', 'open-url', 'launch-app', 'type-text', 'play-sound', 'run-command']

  const [actionName, setActionName] = useState<string>('')
  const [actionValue, setActionValue] = useState<string>('')
  const [actionProcess, setActionProcess] = useState<string>('')
  const [actionType, setActionType] = useState<string>('none')

  useEffect(() => {
    setActionName(actions[selectedButton.id].label)
    setActionValue(actions[selectedButton.id].value)
    setActionProcess(actions[selectedButton.id].process || '')
    setActionType(actions[selectedButton.id].type)
  }, [selectedButton, actions])

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    const updatedAction = {
      label: actionName,
      type: actionType,
      value: actionValue,
      process: actionProcess
    }

    try {
      const config = await window.api.actions.update(selectedButton.id, updatedAction)
      setActions(config.actions)
    } catch (error) {
      console.error('Failed to save action:', error)
    }
  }

  return (
    <section className="flex bg-s-gray w-full gap-12 rounded-xl p-4">
      <form className="flex flex-col gap-8 w-full" onSubmit={handleSubmit}>
        <div className="flex flex-col gap-6">
          <div className="flex gap-6">
            <label className="flex flex-col gap-2 w-full">
              <span className="text-lg font-bold">Action Name</span>
              <input
                value={actionName}
                onChange={({ target }) => setActionName(target.value)}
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
                  {actionTypes.map((type) => (
                    <option
                      key={type}
                      value={type}
                      selected={actionType === type}
                      onChange={({ target }) => setActionType(target.value)}
                    >
                      {type}
                    </option>
                  ))}
                </select>

                <IoIosArrowDropdownCircle className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none size-4" />
              </div>
            </label>
          </div>

          <div className="flex gap-6">
            <label className="flex flex-col gap-2 w-full">
              <span className="text-lg font-bold">Action Value</span>
              <input
                type="text"
                value={actionValue}
                onChange={({ target }) => setActionValue(target.value)}
                placeholder="C://../../Chrome.lnk"
                className="rounded-xl py-2 px-4 pr-10 bg-s-gray-2"
                required
              />
            </label>

            <label className="flex flex-col gap-2 w-full">
              <span className="text-lg font-bold">Action Process</span>
              <input
                type="text"
                value={actionProcess}
                onChange={({ target }) => setActionProcess(target.value)}
                placeholder="Chrome"
                className="rounded-xl py-2 px-4 pr-10 bg-s-gray-2"
              />
            </label>
          </div>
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
              className={`size-6 rounded-sm ${button.id === selectedButton.id ? 'bg-s-green' : 'cursor-pointer bg-s-gray-2'}`}
              onClick={() => button.id !== selectedButton.id && setSelectedButton(button)}
            />
          ))}
        </div>
      </div>
    </section>
  )
}

export default EditActionForm
