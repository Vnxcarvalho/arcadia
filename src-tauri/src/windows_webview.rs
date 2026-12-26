//! WebView2 memory management.

use tauri::{AppHandle, Manager};
use webview2_com::Microsoft::Web::WebView2::Win32::{
    ICoreWebView2_19, COREWEBVIEW2_MEMORY_USAGE_TARGET_LEVEL_LOW,
    COREWEBVIEW2_MEMORY_USAGE_TARGET_LEVEL_NORMAL,
};
use windows_core::Interface;

/// Asks WebView2 to keep every app window at a low (or back at the normal) memory target. Low lets
/// it drop caches and swap memory out; pages keep running. Older runtimes lack the
/// interface and only log that.
pub fn set_memory_mode(app: &AppHandle, low: bool) {
    let level = if low {
        COREWEBVIEW2_MEMORY_USAGE_TARGET_LEVEL_LOW
    } else {
        COREWEBVIEW2_MEMORY_USAGE_TARGET_LEVEL_NORMAL
    };
    for (label, window) in app.webview_windows() {
        let result = window.with_webview(move |webview| {
            // SAFETY: `with_webview` runs on the main thread, which owns the WebView2 objects.
            let applied = unsafe {
                webview
                    .controller()
                    .CoreWebView2()
                    .and_then(|core| core.cast::<ICoreWebView2_19>())
                    .and_then(|core| core.SetMemoryUsageTargetLevel(level))
            };
            match applied {
                Ok(()) => eprintln!("[WebView2] memory target of '{label}': low={low}"),
                Err(error) => eprintln!("[WebView2] could not set the memory target: {error}"),
            }
        });
        if let Err(error) = result {
            eprintln!("[WebView2] could not reach the webview: {error}");
        }
    }
}

/// ```cpp
/// HRESULT hr = webview->TrySuspend(&completed_handler);
/// ```
pub fn suspend() -> Result<(), String> {
    eprintln!("[WebView2] Suspend (stub)");
    // TODO: implementar bindings COM para TrySuspend
    Ok(())
}

pub fn resume() -> Result<(), String> {
    eprintln!("[WebView2] Resume (stub)");
    // TODO: implementar bindings COM para TryResume
    Ok(())
}
