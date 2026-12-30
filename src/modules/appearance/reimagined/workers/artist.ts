import { Logger } from "@/utils/logger";
import { wrapAlbumBlocks } from "../utils/album";
import { replaceTag } from "../utils/plugins";

const log = new Logger("reimagined.worker.artist");

export class ArtistWorker {
  private artistId = String(location.pathname.match(/^\/artist\/(\d+)(?:-|\/|$)/)?.[1]);
  private UI = new UI();

  init() {
    log.debug(this.artistId);
    if (!this.artistId)
      return

    return this.handle();
  }

  handle() {
    this.assignClasses();
    this.fancyFacets();

    return {
    }
  }

  private assignClasses(): void {
    this.UI.centerContent.addClass("wau artist");
    this.UI.albumOutput.addClass("wau release-container");
  }

  fancyFacets(): void {
    const $miscTitle = $(".facetColumn .facetTitle")
      .filter((_, element) => element.textContent?.trim() === "Misc.")
      .last();
    const $miscFacet = $miscTitle.next(".facet");

    if (
      $miscTitle.length &&
      $miscFacet.length &&
      !(
        $miscTitle.parent(".facetItem").length &&
        $miscFacet.parent().is($miscTitle.parent())
      )
    ) {
      $miscTitle.add($miscFacet).wrapAll('<div class="facetItem"></div>');
    }

    $(".facetItem").each((_, element) => replaceTag(element, "details"));
    $(".facetItem > .facetTitle").each(function (_, element) {
      const text = Array.from(element.childNodes)
        .filter((node) => node.nodeType === Node.TEXT_NODE)
        .map((node) => node.textContent)
        .join("")
        .trim();

      element.textContent = "";
      $(element).append(`<span>${text}</span>`);

      replaceTag(element, "summary");
    });

    const $facetColumn = $(".facetColumn");
    const $facetContent = $(".facetContent");
    if (!$facetColumn.length || !$facetContent.length) return;

    const $facets = $facetColumn.add($facetContent);
    if ($facets.parent(".wau.facets-wrapper").length === $facets.length) return;

    $facets.wrapAll('<div class="wau facets-wrapper"></div>');
  }
}

class UI {
  readonly centerContent = $("#centerContent");
  readonly albumOutput = $("#albumOutput");
  readonly artistHeader = $(".artistHeader");
  readonly artistImageAndTopBox = $(".artistImage, .artistTopBox");
  readonly artistFilterButtons = $(".artistHeader ~ .filterRow.buttons");
  readonly artistSearch = $(".largeSearch#toggleSearch");
  readonly sections = $(".section.mediaList, .section.relatedArtists");

  constructor() {
    this.wrapArtistHeader();
    this.wrapArtistSections();
    this.waitForProgressAndWrap();
    this.artistImageAndTopBox.wrapAll("<div class='wau artist-box-wrapper'></div>",);

    log.debug("ui initialized");
  }

  private wrapArtistHeader(): void {
    const $artistHeaderWrapper = $("<div class='wau artist-header-wrapper'></div>");
    this.artistFilterButtons.attr("class", "wau artist-filter-buttons");

    this.artistSearch
      .add(this.artistFilterButtons)
      .wrapAll("<div class='wau artist-search-wrapper'></div>");
    this.artistHeader.wrap($artistHeaderWrapper);
  }

  private wrapArtistSections(): void {
    this.sections.wrapAll('<div class="wau artist-other-wrapper"></div>');

    $(`
      .wau.artist-other-wrapper ~ .sectionHeading,
      .wau.artist-other-wrapper ~ .tag.add,
      .wau.artist-other-wrapper ~ #addTag,
      .wau.artist-other-wrapper ~ .tag
    `).wrapAll("<div class='wau artist-tags'></div>");
  }

  private waitForProgressAndWrap(): void {
    const deadline = Date.now() + 3000;

    const checkForProgress = () => {
      if ($(".btx-progress").length) {
        this.wrapListenRows();

        wrapAlbumBlocks(this.albumOutput, ".albumBlock", "wau release-wrapper small");
        return;
      }

      if (Date.now() < deadline) {
        window.setTimeout(checkForProgress, 100);
      }
    };

    checkForProgress();
  }

  private wrapListenRows(): void {
    $(".subHeadline").each((_, element) => {
      const $listenRow = $(element).nextAll(".listenRow.artist").first();
      if (!$listenRow.length) return;

      $(element)
        .nextUntil($listenRow)
        .addBack()
        .add($listenRow)
        .wrapAll("<div class='wau artist-listen-row'></div>");
    });
  }
}
