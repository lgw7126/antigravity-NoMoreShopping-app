import os
import shutil
import urllib.request

# Base paths
extension_dir = os.path.dirname(os.path.abspath(__file__))
lib_dir = os.path.join(extension_dir, "lib")
icon_src = r"C:\Users\kikin\AppData\Local\Temp\receipt_icon.png" # Fallback or dynamic
# Let's search for the exact brain path
icon_src_exact = r"C:\Users\kikin\.gemini\antigravity-ide\brain\497ee3e0-d0b9-4e21-bfd9-41027572fb25\receipt_icon_1782383063525.png"
icon_dst = os.path.join(extension_dir, "icon128.png")

# URLs to download
urls = {
    "tailwind.js": "https://cdn.tailwindcss.com",
    "lucide.min.js": "https://unpkg.com/lucide@latest",
    "confetti.browser.min.js": "https://cdn.jsdelivr.net/npm/canvas-confetti@1.6.0/dist/confetti.browser.min.js"
}

def main():
    # 1. Create directories
    print(f"Creating directory: {lib_dir}")
    os.makedirs(lib_dir, exist_ok=True)

    # 2. Download libraries
    headers = {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/123.0.0.0 Safari/537.36'
    }
    
    for filename, url in urls.items():
        dst_path = os.path.join(lib_dir, filename)
        print(f"Downloading {url} -> {dst_path}...")
        try:
            req = urllib.request.Request(url, headers=headers)
            with urllib.request.urlopen(req) as response, open(dst_path, 'wb') as out_file:
                shutil.copyfileobj(response, out_file)
            print(f"Successfully downloaded {filename}")
        except Exception as e:
            print(f"Error downloading {filename}: {e}")

    # 3. Copy generated icon
    icon_src_to_use = icon_src_exact if os.path.exists(icon_src_exact) else icon_src
    if os.path.exists(icon_src_to_use):
        print(f"Copying icon from {icon_src_to_use} -> {icon_dst}")
        try:
            shutil.copy(icon_src_to_use, icon_dst)
            print("Successfully copied extension icon!")
        except Exception as e:
            print(f"Error copying icon: {e}")
    else:
        print(f"Warning: Source icon not found at {icon_src_to_use}")

if __name__ == "__main__":
    main()
