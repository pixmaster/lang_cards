import { isSupported } from '@/lib/recognizer.js';

import SpeakButton from './SpeakButton.jsx';

export default isSupported ? SpeakButton : null;
