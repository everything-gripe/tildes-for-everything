export type Data = User | Group | Comment | Post | List | MoreComments;
export type ListData<T extends Data> = List<T> & Data;
export type EverythingData<T extends Data = Data> = Everything<Required<T>> & Required<T>;
export declare enum Kind {
    List = "Listing",
    MoreComments = "more",
    User = "t2",
    Group = "t5",
    Comment = "t1",
    Post = "t3"
}
type Required<T> = {
    [P in keyof T]-?: T[P];
};
type MarkdownText = string;
type MarkdownHtml = string;
type MarkdownFieldTypes = string;
type Markdown<T extends MarkdownFieldTypes, TData extends Data> = MarkdownBase<T, TData> & {
    [K in T]?: MarkdownText;
} & {
    [K in `${T}_html`]?: MarkdownHtml | null;
};
declare abstract class MarkdownBase<T extends MarkdownFieldTypes, TData extends Data> {
    abstract readonly markdownFields?: ReadonlyArray<T>;
    isKey?(key: keyof this | any): key is keyof this;
    isMarkdown?(value: any): value is MarkdownText | MarkdownHtml;
    buildMarkdown?(buildMarkdown: (markdownField: keyof this, markdownFieldHtml: keyof this) => void): () => EverythingData<TData>;
    buildHtmlFromMarkdown?: (() => EverythingData<TData>) | undefined;
    buildMarkdownFromHtml?: (() => EverythingData<TData>) | undefined;
}
export declare class Everything<T extends Data = Data> {
    static list<T extends Data = Data>(list: Partial<List<T>>): EverythingData<ListData<T>>;
    static moreComments(moreComments: Partial<MoreComments>): EverythingData<MoreComments>;
    static user(user: Partial<User>): EverythingData<User>;
    static group(group: Partial<Group>): EverythingData<Group>;
    static comment(comment: Partial<Comment>): EverythingData<Comment>;
    static post(post: Partial<Post>): EverythingData<Post>;
    private static Constructor;
    constructor(kind: Kind, data: Required<T>);
    readonly kind: Kind;
    readonly data: Required<T>;
}
export declare class List<T extends Data = Data> {
    after?: string | null;
    dist?: number | null;
    modhash?: string;
    geo_filter?: null;
    children?: (EverythingData<T>)[];
    before?: string | null;
    static isGroup(everything: EverythingData): everything is EverythingData<Group>;
    toAutocompleteV1?(): AutocompleteV1;
}
export declare class MoreComments {
    count: number;
    name: string;
    id: string;
    parent_id: string;
    depth: number;
    children: Array<string>;
}
export declare abstract class GroupBase<T extends MarkdownFieldTypes, TData extends Data> extends MarkdownBase<T, TData> {
    restrict_posting?: boolean;
    user_is_banned?: null;
    free_form_reports?: boolean;
    user_is_muted?: null;
    display_name?: string;
    header_img?: string;
    title?: string;
    icon_size?: (number)[] | null;
    primary_color?: string;
    icon_img?: string;
    display_name_prefixed?: string;
    subscribers?: number;
    name?: string;
    quarantine?: boolean;
    public_description?: MarkdownText;
    community_icon?: string;
    header_size?: (number)[] | null;
    key_color?: string;
    user_is_subscriber?: null;
    allowed_media_in_comments?: (string)[] | null;
    submit_text_label?: string;
    link_flair_position?: string;
    accept_followers?: boolean;
    link_flair_enabled?: boolean;
    disable_contributor_requests?: boolean;
    subreddit_type?: string;
    banner_img?: string;
    show_media?: boolean;
    user_is_moderator?: null;
    description?: MarkdownText;
    submit_link_label?: string;
    restrict_commenting?: boolean;
    url?: string;
    banner_size?: null;
    user_is_contributor?: null;
}
declare const GroupMarkdownFields: readonly ["submit_text", "description", "public_description"];
type GroupMarkdownFieldTypes = typeof GroupMarkdownFields[number];
export declare class Group extends GroupBase<GroupMarkdownFieldTypes, Group> implements Markdown<GroupMarkdownFieldTypes, Group> {
    readonly markdownFields?: readonly ["submit_text", "description", "public_description"] | undefined;
    user_flair_background_color?: null;
    submit_text_html?: MarkdownHtml;
    wiki_enabled?: boolean;
    user_can_flair_in_sr?: null;
    allow_galleries?: boolean;
    active_user_count?: number;
    accounts_active?: number;
    public_traffic?: boolean;
    user_flair_richtext?: (null)[];
    videostream_links_count?: number;
    hide_ads?: boolean;
    prediction_leaderboard_entry_type?: string;
    emojis_enabled?: boolean;
    advertiser_category?: string;
    comment_score_hide_mins?: number;
    allow_predictions?: boolean;
    user_has_favorited?: null;
    user_flair_template_id?: null;
    banner_background_image?: string;
    original_content_tag_enabled?: boolean;
    community_reviewed?: boolean;
    submit_text?: MarkdownText;
    description_html?: MarkdownHtml;
    spoilers_enabled?: boolean;
    comment_contribution_settings?: CommentContributionSettings;
    allow_talks?: boolean;
    user_flair_position?: string;
    all_original_content?: boolean;
    has_menu_widget?: boolean;
    is_enrolled_in_new_modmail?: null;
    can_assign_user_flair?: boolean;
    created?: number;
    wls?: number;
    show_media_preview?: boolean;
    submission_type?: string;
    allow_videogifs?: boolean;
    should_archive_posts?: boolean;
    user_flair_type?: string;
    allow_polls?: boolean;
    collapse_deleted_comments?: boolean;
    emojis_custom_size?: null;
    public_description_html?: MarkdownHtml;
    allow_videos?: boolean;
    is_crosspostable_subreddit?: boolean;
    notification_level?: null;
    should_show_media_in_comments_setting?: boolean;
    can_assign_link_flair?: boolean;
    accounts_active_is_fuzzed?: boolean;
    allow_prediction_contributors?: boolean;
    user_sr_flair_enabled?: null;
    user_flair_enabled_in_sr?: boolean;
    allow_chat_post_creation?: boolean;
    allow_discovery?: boolean;
    user_sr_theme_enabled?: boolean;
    suggested_comment_sort?: null;
    user_flair_text?: null;
    banner_background_color?: string;
    id?: string;
    over18?: boolean;
    header_title?: string;
    is_chat_post_feature_enabled?: boolean;
    user_flair_text_color?: null;
    user_flair_css_class?: null;
    allow_images?: boolean;
    lang?: string;
    whitelist_status?: string;
    created_utc?: number;
    mobile_banner_image?: string;
    allow_predictions_tournament?: boolean;
}
export declare class CommentContributionSettings {
    allowed_media_types?: (string)[] | null;
}
export declare class User {
    is_employee?: boolean;
    is_friend?: boolean;
    subreddit?: Subreddit;
    snoovatar_size?: null;
    awardee_karma?: number;
    id?: string;
    verified?: boolean;
    is_gold?: boolean;
    is_mod?: boolean;
    awarder_karma?: number;
    has_verified_email?: boolean;
    icon_img?: string;
    hide_from_robots?: boolean;
    link_karma?: number;
    is_blocked?: boolean;
    total_karma?: number;
    pref_show_snoovatar?: boolean;
    name?: string;
    created?: number;
    created_utc?: number;
    snoovatar_img?: string;
    comment_karma?: number;
    accept_followers?: boolean;
    has_subscribed?: boolean;
}
export declare class Subreddit extends GroupBase<MarkdownFieldTypes, Subreddit> {
    readonly markdownFields?: readonly [] | undefined;
    default_set?: boolean;
    icon_color?: string;
    previous_names?: (null)[] | null;
    over_18?: boolean;
    is_default_icon?: boolean;
    is_default_banner?: boolean;
}
export declare abstract class PostBase<T extends MarkdownFieldTypes, TData extends Data> extends MarkdownBase<T, TData> {
    approved_at_utc?: null;
    subreddit?: string;
    user_reports?: (null)[];
    saved?: boolean;
    mod_reason_title?: null;
    gilded?: number;
    subreddit_name_prefixed?: string;
    downs?: number;
    top_awarded_type?: null;
    name?: string;
    author_flair_background_color?: string;
    subreddit_type?: string;
    ups?: number;
    total_awards_received?: number;
    author_flair_template_id?: null;
    author_fullname?: string;
    can_mod_post?: boolean;
    score?: number;
    approved_by?: null;
    author_premium?: boolean;
    edited?: boolean;
    author_flair_css_class?: string;
    author_flair_richtext?: (null)[];
    gildings?: {};
    mod_note?: null;
    created?: number;
    banned_by?: null;
    author_flair_type?: string;
    likes?: null;
    banned_at_utc?: null;
    archived?: boolean;
    no_follow?: boolean;
    all_awardings?: (null)[];
    awarders?: (null)[];
    can_gild?: boolean;
    locked?: boolean;
    author_flair_text?: string;
    treatment_tags?: (null)[];
    num_reports?: null;
    distinguished?: string | null;
    subreddit_id?: string;
    author_is_blocked?: boolean;
    mod_reason_by?: null;
    removal_reason?: null;
    id?: string;
    report_reasons?: null;
    author?: string;
    send_replies?: boolean;
    author_patreon_flair?: boolean;
    author_flair_text_color?: string;
    permalink?: string;
    stickied?: boolean;
    created_utc?: number;
    mod_reports?: (null)[];
    media_metadata?: (null)[];
}
declare const PostMarkdownFields: readonly ["selftext"];
type PostMarkdownFieldTypes = typeof PostMarkdownFields[number];
export declare class Post extends PostBase<PostMarkdownFieldTypes, Post> implements Markdown<PostMarkdownFieldTypes, Post> {
    readonly markdownFields?: readonly ["selftext"] | undefined;
    selftext?: MarkdownText;
    clicked?: boolean;
    title?: string;
    link_flair_richtext?: (LinkFlairRichtextEntity)[];
    hidden?: boolean;
    pwls?: number;
    link_flair_css_class?: string;
    thumbnail_height?: null;
    parent_whitelist_status?: string;
    hide_score?: boolean;
    quarantine?: boolean;
    link_flair_text_color?: string;
    upvote_ratio?: number;
    media_embed?: {};
    thumbnail_width?: null;
    is_original_content?: boolean;
    secure_media?: null;
    is_reddit_media_domain?: boolean;
    is_meta?: boolean;
    category?: null;
    secure_media_embed?: {};
    link_flair_text?: string | null;
    is_created_from_ads_ui?: boolean;
    thumbnail?: string;
    post_hint?: string;
    content_categories?: null;
    is_self?: boolean;
    link_flair_type?: string;
    wls?: number;
    removed_by_category?: null;
    domain?: string;
    allow_live_comments?: boolean;
    selftext_html?: MarkdownHtml | null;
    suggested_sort?: string | null;
    view_count?: null;
    is_crosspostable?: boolean;
    pinned?: boolean;
    over_18?: boolean;
    preview?: Preview;
    media_only?: boolean;
    link_flair_template_id?: string;
    spoiler?: boolean;
    visited?: boolean;
    removed_by?: null;
    link_flair_background_color?: string;
    is_robot_indexable?: boolean;
    num_duplicates?: number;
    discussion_type?: null;
    num_comments?: number;
    media?: null;
    contest_mode?: boolean;
    whitelist_status?: string;
    url: string;
    subreddit_subscribers?: number;
    num_crossposts?: number;
    is_video?: boolean;
    buildMetadata: ({ headers }?: {
        headers?: {};
    }) => Promise<EverythingData<Post>>;
}
export declare class LinkFlairRichtextEntity {
    e?: string;
    t?: string;
}
export declare class Preview {
    images: (ImagesEntity)[];
    enabled: boolean;
}
export declare class ImagesEntity {
    source: ImageSource;
    resolutions: (ImageSource)[];
    variants: {};
    id: string;
}
export declare class ImageSource {
    url?: string;
    width?: number;
    height?: number;
}
declare const CommentMarkdownFields: readonly ["body"];
type CommentMarkdownFieldTypes = typeof CommentMarkdownFields[number];
export declare class Comment extends PostBase<CommentMarkdownFieldTypes, Comment> implements Markdown<CommentMarkdownFieldTypes, Comment> {
    readonly markdownFields?: readonly ["body"] | undefined;
    comment_type?: null;
    replies?: EverythingData<List<Comment>> | string;
    collapsed_reason_code?: null;
    parent_id?: string;
    collapsed?: boolean;
    body?: MarkdownText;
    is_submitter?: boolean;
    body_html?: MarkdownHtml;
    collapsed_reason?: null;
    associated_award?: null;
    unrepliable_reason?: null;
    score_hidden?: boolean;
    link_id?: string;
    controversiality?: number;
    depth?: number;
    collapsed_because_crowd_control?: null;
}
export declare class AutocompleteV1 {
    subreddits: (AutocompleteV1Subreddit)[];
}
export declare class AutocompleteV1Subreddit {
    numSubscribers: number;
    name: string;
    allowedPostTypes: AllowedPostTypes;
    id: string;
    primaryColor: string;
    communityIcon: string;
    icon: string;
}
export declare class AllowedPostTypes {
    images: boolean;
    text: boolean;
    videos: boolean;
    links: boolean;
    spoilers: boolean;
}
export {};
