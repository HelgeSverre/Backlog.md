"use client";

import React, { useState } from "react";
import Modal from "./Modal";

const FocusTrapTest: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [isSecondOpen, setIsSecondOpen] = useState(false);
  const [log, setLog] = useState<string[]>([]);
  
  const addLog = (message: string) => {
    setLog(prev => [...prev, message]);
  };
  
  return (
    <div className="p-4">
      <h2 className="text-lg font-semibold mb-4">Focus Trap Test</h2>
      
      <div className="space-x-2 mb-4">
        <button
          onClick={() => {
            setIsOpen(true);
            addLog("First modal opened");
          }}
          className="px-4 py-2 bg-blue-500 text-white rounded"
        >
          Open First Modal
        </button>
        
        <button
          onClick={() => {
            setIsSecondOpen(true);
            addLog("Second modal opened");
          }}
          className="px-4 py-2 bg-green-500 text-white rounded"
        >
          Open Second Modal
        </button>
      </div>
      
      <div className="mb-4">
        <h3 className="font-medium mb-2">Test Instructions:</h3>
        <ul className="list-disc pl-5 space-y-1 text-sm">
          <li>Open a modal and try tabbing through elements</li>
          <li>Focus should stay within the modal</li>
          <li>Shift+Tab should cycle focus in reverse</li>
          <li>Escape should close the modal</li>
          <li>When a modal closes, focus should return to the button that opened it</li>
        </ul>
      </div>
      
      <div className="border border-gray-200 p-3 rounded h-40 overflow-y-auto">
        <h3 className="font-medium mb-2">Event Log:</h3>
        {log.length === 0 ? (
          <p className="text-sm text-gray-500">No events logged</p>
        ) : (
          <ul className="space-y-1 text-sm">
            {log.map((entry, index) => (
              <li key={index}>{entry}</li>
            ))}
          </ul>
        )}
      </div>
      
      {/* First Modal */}
      <Modal
        isOpen={isOpen}
        onClose={() => {
          setIsOpen(false);
          addLog("First modal closed");
        }}
        title="First Test Modal"
        actions={
          <button
            onClick={() => {
              setIsOpen(false);
              addLog("First modal closed via action button");
            }}
            className="px-3 py-1 bg-red-500 text-white rounded text-sm"
          >
            Close
          </button>
        }
      >
        <div className="space-y-4">
          <p>This is the first test modal. Try tabbing through the elements below.</p>
          
          <div className="space-y-3">
            <div>
              <label htmlFor="input1" className="block text-sm font-medium mb-1">
                First Input
              </label>
              <input
                id="input1"
                type="text"
                className="w-full p-2 border rounded"
                placeholder="Should be focused first"
                onFocus={() => addLog("First input focused")}
              />
            </div>
            
            <div>
              <label htmlFor="input2" className="block text-sm font-medium mb-1">
                Second Input
              </label>
              <input
                id="input2"
                type="text"
                className="w-full p-2 border rounded"
                placeholder="Tab to me next"
                onFocus={() => addLog("Second input focused")}
              />
            </div>
            
            <div>
              <label htmlFor="select1" className="block text-sm font-medium mb-1">
                Select Option
              </label>
              <select
                id="select1"
                className="w-full p-2 border rounded"
                onFocus={() => addLog("Select focused")}
              >
                <option value="">Select an option</option>
                <option value="1">Option 1</option>
                <option value="2">Option 2</option>
              </select>
            </div>
            
            <div>
              <label htmlFor="textarea1" className="block text-sm font-medium mb-1">
                Textarea
              </label>
              <textarea
                id="textarea1"
                className="w-full p-2 border rounded"
                rows={3}
                onFocus={() => addLog("Textarea focused")}
              ></textarea>
            </div>
            
            <button
              onClick={() => {
                setIsSecondOpen(true);
                addLog("Second modal opened from first modal");
              }}
              className="px-4 py-2 bg-green-500 text-white rounded"
              onFocus={() => addLog("Open second modal button focused")}
            >
              Open Second Modal
            </button>
          </div>
        </div>
      </Modal>
      
      {/* Second Modal */}
      <Modal
        isOpen={isSecondOpen}
        onClose={() => {
          setIsSecondOpen(false);
          addLog("Second modal closed");
        }}
        title="Second Test Modal"
        actions={
          <button
            onClick={() => {
              setIsSecondOpen(false);
              addLog("Second modal closed via action button");
            }}
            className="px-3 py-1 bg-red-500 text-white rounded text-sm"
          >
            Close
          </button>
        }
      >
        <div className="space-y-4">
          <p>This is the second test modal. Focus should be trapped here as well.</p>
          
          <div className="space-y-3">
            <div>
              <label htmlFor="input3" className="block text-sm font-medium mb-1">
                Third Input
              </label>
              <input
                id="input3"
                type="text"
                className="w-full p-2 border rounded"
                placeholder="Should be focused first in this modal"
                onFocus={() => addLog("Third input focused")}
              />
            </div>
            
            <div>
              <label htmlFor="checkbox1" className="flex items-center gap-2">
                <input
                  id="checkbox1"
                  type="checkbox"
                  className="h-4 w-4"
                  onFocus={() => addLog("Checkbox focused")}
                />
                Checkbox option
              </label>
            </div>
            
            <div className="flex gap-2">
              <button
                onClick={() => {
                  setIsSecondOpen(false);
                  addLog("Second modal closed via custom button");
                }}
                className="px-4 py-2 bg-blue-500 text-white rounded flex-1"
                onFocus={() => addLog("Custom close button focused")}
              >
                Custom Close
              </button>
              
              <button
                onClick={() => {
                  setIsSecondOpen(false);
                  setIsOpen(false);
                  addLog("Both modals closed");
                }}
                className="px-4 py-2 bg-purple-500 text-white rounded flex-1"
                onFocus={() => addLog("Close both modals button focused")}
              >
                Close Both
              </button>
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default FocusTrapTest;