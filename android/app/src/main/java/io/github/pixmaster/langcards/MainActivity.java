package io.github.pixmaster.langcards;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    /**
     * "Back" calls this to close the app. The app goes to the background instead, as Android 12 and later does by itself
     * when the app was opened by its icon. A closed activity gets a new WebView the next time, and WebView 145 crashed on
     * every second such start.
     */
    @Override
    public void finishAfterTransition() {
        if (!moveTaskToBack(false)) {
            super.finishAfterTransition();
        }
    }
}
