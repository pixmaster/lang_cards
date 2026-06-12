import { createContext } from 'preact';
import { useContext } from 'preact/hooks';

export const TranslationContext = createContext({});

export const useTranslations = () => useContext(TranslationContext);
