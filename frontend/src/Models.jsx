import React, { createContext, useContext, useEffect, useState } from 'react';
import { settingsAPI } from './utils/api';

const ModelContext = createContext(null);

export function useModels() {
  return useContext(ModelContext);
}

export function ModelProvider({ children }) {
  const [models, setModels] = useState(null);

  useEffect(() => {
    let active = true;
    settingsAPI.models().then(data => {
      if (active) setModels(current => current ?? data);
    }).catch(() => {
      if (active) setModels(current => current ?? { chat: 'GPT', image: 'GPT Image' });
    });
    return () => { active = false; };
  }, []);

  return (
    <ModelContext.Provider value={{ chat: 'GPT', image: 'GPT Image', ...models, setModels }}>
      {children}
    </ModelContext.Provider>
  );
}
