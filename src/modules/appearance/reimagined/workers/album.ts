import { Logger } from "@/utils/logger";
import { apiFetch } from "@/utils/http";

const log = new Logger("reimagined.worker.album");

export class AlbumWorker {
  public albumId!: string;
  private UI = new UI();

  init() {
    this.albumId = String(location.pathname.match(/^\/album\/(\d+)(?:-|\/|$)/)?.[1]);
    if (!this.albumId)
      return

    return this.handle();
  }

  handle() {
    this.assignClasses();

    return {
      showMoreStats: this.showMoreStats(),
      hideProfileInReviewArea: this.hideProfileInReviewArea()
    };
  }

  private assignClasses() {
    this.UI.centerContent.addClass("wau album");
    this.UI.albumTopBoxScores.addClass("scores");
  }

  /**
   * automatically show more stats under album scores
   */
  showMoreStats() {
    const $placeholder = $(`
      <div class="wau album-more-stats placeholder">
        <button class="showUsers" data-item-id="${this.albumId}" data-type="album_favorites">
        <div><i class="fa-solid fa-star"></i> 0<span class="tooltiptext">Favorites</span></div></button>
        <div><i class="fa-solid fa-heart"></i> 0<span class="tooltiptext">Likes</span></div>
        <div><i class="fa-solid fa-headphones"></i> 9,186<span class="tooltiptext">Listens</span></div>
        <div><i class="fa-solid fa-album-collection"></i> 0<span class="tooltiptext">In Library</span></div>
        <div><i class="fa-solid fa-list"></i> 0<span class="tooltiptext">Lists</span></div>
      </div>
    `);

    this.UI.albumTopBoxScores.append($placeholder);

    apiFetch("/scripts/moreStatsAlbum.php", "POST", { albumId: this.albumId })
      .then((moreStats) => {
        const $albumMoreDetails = $("<div class='wau album-more-stats'></div>")
          .append(moreStats);

        this.UI.albumTopBoxScores.children(".wau.album-more-stats.placeholder").hide();
        this.UI.albumTopBoxScores.append($albumMoreDetails);
      })
      .catch((error) => log.error(error));
  }

  /**
   * review area features
   */
  hideProfileInReviewArea() {

  }
}

class UI {
  readonly centerContent = $("#centerContent");
  readonly albumTopBoxScores = $(".albumTopBox:not(.info, .cover)");
  readonly albumActions = $(".albumActions");
  readonly ratingTextBoxContainer = $(".ratingTextBoxContainer")

  reviewArea: JQuery<HTMLElement> & {
    userReviewName: JQuery<HTMLElement>;
    userReviewImage: JQuery<HTMLElement>;
  };

  constructor() {
    this.reviewArea = this.getReviewArea();
  }

  private getReviewArea(): JQuery<HTMLElement> & {
    userReviewName: JQuery<HTMLElement>;
    userReviewImage: JQuery<HTMLElement>;
  } {
    this.albumActions.add(this.ratingTextBoxContainer).wrapAll("<div class='wau album-review-area'></div>");

    const $reviewArea = $(".wau.album-review-area");
    return Object.assign($reviewArea, {
      userReviewName: $reviewArea.find(".userReviewName"),
      userReviewImage: $reviewArea.find(".userReviewImage"),
    });
  }
}
