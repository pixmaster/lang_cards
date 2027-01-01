package io.github.pixmaster.langcards;

import com.getcapacitor.Plugin;
import java.util.List;

/** The plugins that only this build has: the APK from GitHub updates itself. */
final class StorePlugins {

    static final List<Class<? extends Plugin>> ALL = List.of(Updater.class);

    private StorePlugins() {}
}
