//go:build windows

// JEG Auto – Used Parts Price Check
// Native Windows app (WebView2) that gives rough second-hand price estimates
// for car parts in the South African market.
package main

import (
	"bytes"
	_ "embed"
	"encoding/base64"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"os"
	"path/filepath"
	"strings"
	"syscall"
	"time"
	"unsafe"

	webview2 "github.com/jchv/go-webview2"
)

//go:embed ui/index.html
var page string

//go:embed ui/logo.png
var logoPNG []byte

//go:embed ui/sora-latin-400-normal.woff2
var sora400 []byte

//go:embed ui/sora-latin-600-normal.woff2
var sora600 []byte

//go:embed ui/sora-latin-800-normal.woff2
var sora800 []byte

const appName = "JEG Price Check"

func dataDir() string {
	base, err := os.UserConfigDir()
	if err != nil {
		base = "."
	}
	d := filepath.Join(base, appName)
	_ = os.MkdirAll(d, 0o755)
	return d
}

func statePath() string { return filepath.Join(dataDir(), "state.json") }

func messageBox(title, text string) {
	user32 := syscall.NewLazyDLL("user32.dll")
	mb := user32.NewProc("MessageBoxW")
	t, _ := syscall.UTF16PtrFromString(title)
	m, _ := syscall.UTF16PtrFromString(text)
	mb.Call(0, uintptr(unsafe.Pointer(m)), uintptr(unsafe.Pointer(t)), 0x40)
}

// ---- bound functions (called from JS, return Promises there) ----

func loadState() string {
	b, err := os.ReadFile(statePath())
	if err != nil {
		return "{}"
	}
	return string(b)
}

func saveState(s string) error {
	if !json.Valid([]byte(s)) {
		return errors.New("invalid state")
	}
	tmp := statePath() + ".tmp"
	if err := os.WriteFile(tmp, []byte(s), 0o600); err != nil {
		return err
	}
	return os.Rename(tmp, statePath())
}

// aiEstimate asks the Anthropic API for a second opinion. Optional: only
// used when the user has put their own API key in Settings.
func aiEstimate(apiKey, model, prompt string) (string, error) {
	apiKey = strings.TrimSpace(apiKey)
	if apiKey == "" {
		return "", errors.New("no API key set")
	}
	if model == "" {
		model = "claude-haiku-5-5"
	}
	body, _ := json.Marshal(map[string]any{
		"model":      model,
		"max_tokens": 700,
		"messages":   []map[string]string{{"role": "user", "content": prompt}},
	})
	req, _ := http.NewRequest("POST", "https://api.anthropic.com/v1/messages", bytes.NewReader(body))
	req.Header.Set("x-api-key", apiKey)
	req.Header.Set("anthropic-version", "2023-06-01")
	req.Header.Set("content-type", "application/json")
	client := &http.Client{Timeout: 60 * time.Second}
	res, err := client.Do(req)
	if err != nil {
		return "", fmt.Errorf("couldn't reach the AI service: %v", err)
	}
	defer res.Body.Close()
	raw, _ := io.ReadAll(res.Body)
	var out struct {
		Content []struct {
			Type string `json:"type"`
			Text string `json:"text"`
		} `json:"content"`
		Error *struct {
			Message string `json:"message"`
		} `json:"error"`
	}
	_ = json.Unmarshal(raw, &out)
	if res.StatusCode != 200 {
		if out.Error != nil {
			return "", errors.New(out.Error.Message)
		}
		return "", fmt.Errorf("AI service returned %d", res.StatusCode)
	}
	var sb strings.Builder
	for _, c := range out.Content {
		if c.Type == "text" {
			sb.WriteString(c.Text)
		}
	}
	return sb.String(), nil
}

func main() {
	b64 := base64.StdEncoding.EncodeToString
	html := strings.NewReplacer(
		"{{LOGO}}", "data:image/png;base64,"+b64(logoPNG),
		"{{SORA400}}", "data:font/woff2;base64,"+b64(sora400),
		"{{SORA600}}", "data:font/woff2;base64,"+b64(sora600),
		"{{SORA800}}", "data:font/woff2;base64,"+b64(sora800),
	).Replace(page)

	w := webview2.NewWithOptions(webview2.WebViewOptions{
		Debug:     false,
		AutoFocus: true,
		DataPath:  filepath.Join(dataDir(), "webview"),
		WindowOptions: webview2.WindowOptions{
			Title:  "JEG Auto – Used Parts Price Check",
			Width:  1240,
			Height: 820,
			IconId: 1,
			Center: true,
		},
	})
	if w == nil {
		messageBox(appName, "This app needs the Microsoft Edge WebView2 Runtime.\n\nIt ships with Windows 10/11 — if it's missing, install it from:\nhttps://go.microsoft.com/fwlink/p/?LinkId=2124703")
		return
	}
	defer w.Destroy()
	w.SetSize(980, 640, webview2.HintMin)
	_ = w.Bind("loadState", loadState)
	_ = w.Bind("saveState", saveState)
	_ = w.Bind("aiEstimate", aiEstimate)
	w.SetHtml(html)
	w.Run()
}
