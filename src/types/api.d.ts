namespace AOTY {
  interface User {
    userName: string;
    displayName: string | null;
    imageURL: string | null;
    location: string | null;
    about: string | null;
    color: string | null;
    links: UserLinks | null;
    ratingDestribution: null; // TODO:
  }
  interface UserLinks {
    soundcloud: string | null;
    twitter: string | null;
    lastfm: string | null;
    website: string | null;
  }
  interface UserStats {
    profile: UserProfileStats;
    contributor: UserContributorStats;
  }
  interface UserProfileStats {

  }
  interface UserContributionStats {

  }

  interface Publication {
    name: string;
    id: number;
  }

  interface UserReviewState {
    isLiked: boolean;
    isHidden: boolean;
    isShortened: boolean;
  }

  interface UserReviewAuthor {
    displayName: string;
    userName: string;
  }

  interface UserReview {
    id: number;
    albumId: number;
    content: string;
    author: UserReviewAuthor;
    interactions: UserReviewInteractions;
    date?: Date;
    state?: UserReviewState;
    score: number | null;
  }
}

