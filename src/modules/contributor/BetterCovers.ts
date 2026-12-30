import { settings } from "../../settings";
import { gmFetch } from "../../utils/http";
import { Logger } from "../../utils/logger";
import { StatusManager } from "../../utils/status";
import { processImage } from "../../images";

const log = new Logger("bettercovers");

export class BetterCovers {
  constructor() { }

  static init(): void {
    const observer = new MutationObserver(() => {
      const isTargetPage = window.location.pathname.includes(
        "/album/add-cover.php",
      );
      const coverBox = document.querySelector(".addCoverBox");
      const isAlreadyInjected = coverBox?.querySelector("#wau-bettercovers");

      if (isTargetPage && coverBox && !isAlreadyInjected) {
        log.debug("add-cover.php page detected, injecting cover utility...");
        this.inject(coverBox);
      }
    });

    observer.observe(document.body, { childList: true, subtree: true });
  }

  static inject(container: Element): void {
    log.debug("injecting cover URL input UI...");
    const wrapper = document.createElement("div");
    wrapper.id = "wau-bettercovers";
    wrapper.className = "wau ui container";

    wrapper.innerHTML = `
      <div class="wau ui heading">
          <a class='wau ui info-box' title="Auto-fill new release form using data from Apple Music, Spotify, etc.">
            <svg viewBox="0 0 256 256" xmlns="http://www.w3.org/2000/svg"><path d="M69.23 26.1715L62.776 50.336C65.5313 50.5508 68.1182 51.7465 70.067 53.706C74.327 57.966 74.6085 64.6605 70.881 69.2305C70.6325 69.535 70.3235 69.7805 70.0395 70.064C65.4955 74.608 58.244 74.6515 53.7 70.1075C51.637 68.0445 50.554 65.404 50.35 62.7155L26.173 69.2695L32.618 93.3245C33.0135 93.1345 33.4405 92.9835 33.858 92.84C36.0692 92.083 38.4553 91.9995 40.714 92.6C46.533 94.159 50.1095 99.876 49.1665 105.698C49.104 106.086 48.9695 106.455 48.865 106.842C47.202 113.05 40.9 116.639 34.693 114.976C31.8915 114.225 29.638 112.547 28.129 110.345L10.5 127.999L28.1525 145.628C29.662 143.439 31.8885 141.737 34.6675 140.992C40.487 139.433 46.4845 142.551 48.5785 148.064C48.7185 148.432 48.7785 148.811 48.883 149.199C50.546 155.406 46.883 161.752 40.6755 163.415C37.8965 164.16 35.117 163.799 32.7155 162.658L26.1715 186.77L50.355 193.295C50.5565 190.618 51.655 187.983 53.706 185.932C55.3035 184.335 57.196 183.255 59.248 182.775C62.668 181.975 66.3745 182.788 69.231 185.119C69.5355 185.368 69.781 185.676 70.0645 185.96C74.6085 190.504 74.652 197.756 70.108 202.3C68.0445 204.363 65.4045 205.446 62.716 205.65L69.27 229.827L93.3955 223.363C92.2275 220.932 91.8455 218.104 92.6005 215.286C93.77 210.922 97.2555 207.82 101.387 206.923C102.765 206.624 104.243 206.597 105.698 206.833C106.086 206.896 106.384 207.05 106.772 207.154C112.979 208.817 116.639 215.1 114.976 221.307C114.234 224.075 112.506 226.286 110.327 227.8L127.998 245.5L145.628 227.848C143.439 226.338 141.737 224.111 140.992 221.333C139.433 215.513 142.551 209.516 148.064 207.421C148.431 207.282 148.812 207.221 149.199 207.117C155.407 205.454 161.752 209.117 163.415 215.324C164.16 218.103 163.799 220.882 162.658 223.284L186.77 229.828L193.224 205.663C190.564 205.458 187.984 204.345 185.933 202.294C181.389 197.75 181.326 190.428 185.87 185.883C187.574 184.18 189.656 183.099 191.857 182.682C195.527 181.987 199.46 183.052 202.3 185.892C204.364 187.955 205.462 190.591 205.65 193.284L229.827 186.73L223.363 162.605C220.933 163.773 218.104 164.155 215.286 163.4C209.079 161.737 205.401 155.383 207.064 149.176C208.104 145.296 210.98 142.452 214.521 141.245C216.71 140.497 219.073 140.42 221.307 141.025C224.075 141.766 226.287 143.495 227.8 145.673L245.5 128.001L227.848 110.372C226.338 112.561 224.112 114.263 221.333 115.007C215.126 116.671 208.71 113.027 207.046 106.82C205.383 100.613 209.117 94.2485 215.324 92.5855C218.104 91.8405 220.883 92.2015 223.285 93.3425L229.829 69.23L205.663 62.776C205.458 65.436 204.345 68.016 202.294 70.067C197.75 74.611 190.428 74.6735 185.883 70.1295C181.339 65.5855 181.349 58.244 185.893 53.7C187.597 51.996 189.687 50.925 191.88 50.499C192.337 50.41 192.803 50.3125 193.266 50.2795L186.731 26.1735L162.605 32.6375C163.789 35.0635 164.155 37.896 163.4 40.714C161.737 46.9215 155.383 50.5995 149.176 48.9365C142.969 47.2735 139.361 40.9005 141.025 34.6935C141.733 32.022 143.376 29.6931 145.654 28.1295L128.002 10.5L110.373 28.1525C112.562 29.662 114.264 31.8885 115.008 34.6675C116.672 40.8745 113.028 47.2905 106.821 48.9535C100.614 50.6165 94.2495 46.8825 92.586 40.6755C91.841 37.8965 92.202 35.117 93.343 32.7155L69.23 26.1715ZM120.845 60.71C123.175 60.025 125.614 59.698 128.027 59.698C134.462 59.698 140.879 62.095 145.809 67.0255L188.945 110.225C198.806 120.085 198.835 135.948 188.974 145.809L145.775 188.945C135.914 198.806 120.051 198.835 110.19 188.974L67.0545 145.775C57.1935 135.914 57.165 120.052 67.026 110.19L110.225 67.0545C113.306 63.973 116.962 61.851 120.845 60.71ZM116.904 92.2625C101.681 96.996 90.5795 111.205 90.5795 127.988C90.5795 148.643 107.332 165.42 127.988 165.42C148.643 165.42 165.421 148.667 165.421 128.012C165.421 107.356 148.667 90.579 128.012 90.579C124.245 90.5763 120.5 91.1439 116.904 92.2625Z"/></svg>
          </a>
          <span>better covers</span>
      </div>
      <div class='wau ui column gap-8'>
        <div class='wau ui row' id='wau-bettercovers-toolbox'>
          <a id='wau-bettercovers-addNoCover' class='wau ui anchor'>Add "No Cover"</a>
        </div>
        <div class='wau ui row'>
            <input type="text" id="wau-bettercovers-input" class="wau ui input" placeholder="Paste direct image URL or SoundCloud link...">
            <button type="button" id="wau-bettercovers-button" class="wau ui button primary">Get</button>
        </div>
      </div>
      <div id="wau-bettercovers-status" class="wau ui status"></div>
      <div id="wau-bettercovers-preview" style="display: none; margin-top: 10px;">
          <img id="wau-bettercovers-preview-img" style="max-width: 200px; max-height: 200px; display: block; margin: 0 auto;" />
      </div>
    `;

    container.insertBefore(wrapper, container.firstChild);

    $("#wau-bettercovers-button").on("click", this.handle.bind(this));
    $("#wau-bettercovers-input").on("keypress", (event: Event) => {
      const keyEvent = event as KeyboardEvent;
      if (keyEvent.key === "Enter") {
        keyEvent.preventDefault();
        this.handle();
      }
    });

    $("#wau-bettercovers-addNoCover").on("click", () => {
      $("#wau-bettercovers-input").val(
        "https://raw.githubusercontent.com/woidzero/waotyutil/master/assets/noCoverArt.png",
      );
    });
  }

  static async handle(): Promise<void> {
    const status = new StatusManager("wau-bettercovers-status");

    try {
      const urlInput = document.getElementById(
        "wau-bettercovers-input",
      ) as HTMLInputElement;
      const rawUrl = urlInput.value.trim();

      if (!rawUrl)
        throw new Error("Please enter an image link or SoundCloud URL.");

      status.loading("Downloading image...");
      const url = this.processSNDCND(rawUrl);
      log.debug("starting download from final URL:", url);

      const blob: Blob = await gmFetch(url, {
        responseType: "blob",
        headers: {
          Accept:
            "image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8",
        },
      });

      status.loading("Processing and compressing image...");
      log.debug("downloaded blob size:", blob.size, "type:", blob.type);

      const compressedBlob = await processImage(
        {
          maxSize: settings.get<number>("maxSize"),
          quality: settings.get<number>("quality"),
          targetBytes: settings.get<number>("targetBytes") * 1024 * 1024,
        },
        blob,
      );

      log.debug(
        "compression finished. resulting blob size:",
        compressedBlob.size,
      );

      const file = new File([compressedBlob], "cover.jpg", {
        type: "image/jpeg",
      });

      const oldForm = document.querySelector(".addCoverBox form");
      const fileInput = oldForm
        ? oldForm.querySelector('input[type="file"]')
        : null;

      if (!fileInput) throw new Error("file input element not found.");

      const dataTransfer = new DataTransfer();
      dataTransfer.items.add(file);
      (fileInput as HTMLInputElement).files = dataTransfer.files;
      log.debug("file injected into form file input successfully.");

      if (oldForm) (oldForm as HTMLElement).style.display = "block";

      const previewContainer = document.getElementById(
        "wau-bettercovers-preview",
      )!;
      const previewImg = document.getElementById(
        "wau-bettercovers-preview-img",
      ) as HTMLImageElement;
      const objectUrl = URL.createObjectURL(compressedBlob);
      previewImg.src = objectUrl;
      previewContainer.style.display = "block";

      status.success(
        `Done! Size: ${(file.size / 1024 / 1024).toFixed(2)} MB.`,
      );
      log.debug("cover processing success");
    } catch (error: any) {
      log.error("cover download or processing failed:", error);
      status.error(error.message || "unknown error.");
      return;
    }
  }

  private static processSNDCND(url: string): string {
    if (url.includes("sndcdn.com") && url.includes("-t")) {
      const originalUrl = url.replace(
        /-t\d+x\d+(\.[a-zA-Z]+)(\?.*)?$/,
        "-original$1",
      );
      log.debug("SoundCloud URL transformed:", originalUrl);
      return originalUrl;
    }
    return url;
  }
}
