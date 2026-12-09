"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AllowedPostTypes = exports.AutocompleteV1Subreddit = exports.AutocompleteV1 = exports.Comment = exports.ImageSource = exports.ImagesEntity = exports.Preview = exports.LinkFlairRichtextEntity = exports.Post = exports.PostBase = exports.Subreddit = exports.User = exports.CommentContributionSettings = exports.Group = exports.GroupBase = exports.MoreComments = exports.List = exports.Everything = exports.Kind = void 0;
const open_graph_scraper_1 = __importDefault(require("open-graph-scraper"));
const showdown_1 = require("showdown");
const util_1 = require("./util");
var Kind;
(function (Kind) {
    Kind["List"] = "Listing";
    Kind["MoreComments"] = "more";
    Kind["User"] = "t2";
    Kind["Group"] = "t5";
    Kind["Comment"] = "t1";
    Kind["Post"] = "t3";
})(Kind || (exports.Kind = Kind = {}));
class MarkdownBase {
    constructor() {
        this.buildHtmlFromMarkdown = this.buildMarkdown((markdownField, markdownFieldHtml) => {
            const markdownText = this[markdownField];
            if (!this.isMarkdown(markdownText))
                return;
            this[markdownFieldHtml] = new showdown_1.Converter().makeHtml(markdownText);
        });
        this.buildMarkdownFromHtml = this.buildMarkdown((markdownField, markdownFieldHtml) => {
            const markdownHtml = this[markdownFieldHtml];
            if (!this.isMarkdown(markdownHtml))
                return;
            this[markdownField] = new showdown_1.Converter().makeMarkdown(markdownHtml);
        });
    }
    isKey(key) {
        return key in this;
    }
    isMarkdown(value) {
        return typeof value === 'string';
    }
    buildMarkdown(buildMarkdown) {
        return () => {
            for (const markdownField of this.markdownFields) {
                const markdownFieldHtml = `${markdownField}_html`;
                if (!this.isKey(markdownFieldHtml) || !this.isKey(markdownField))
                    continue;
                buildMarkdown(markdownField, markdownFieldHtml);
            }
            return new Return.Parent();
        };
    }
}
//Hack for elevated return of `this`
class Return {
}
Return.Parent = Return;
class Everything {
    static list(list) {
        return new Everything.Constructor(Kind.List, assign(new List(), list));
    }
    static moreComments(moreComments) {
        return new Everything.Constructor(Kind.MoreComments, assign(new MoreComments(), moreComments));
    }
    static user(user) {
        if (user.subreddit) {
            user.subreddit = assign(new Subreddit(), user.subreddit);
        }
        return new Everything.Constructor(Kind.User, assign(new User(), user));
    }
    static group(group) {
        return new Everything.Constructor(Kind.Group, assign(new Group(), group));
    }
    static comment(comment) {
        return new Everything.Constructor(Kind.Comment, assign(new Comment(), comment));
    }
    static post(post) {
        return new Everything.Constructor(Kind.Post, assign(new Post(), post));
    }
    constructor(kind, data) {
        this.kind = kind;
        this.data = data;
        const proxy = new util_1.TypedProxy(this, {
            get: (target, prop) => {
                //TODO: Preferred method if we can get it to work.
                // if (target.isKey(prop)) {
                //     return target[prop];
                // }
                // if (target.isDataKey(prop)) {
                //     return target.data[prop]
                // }
                const value = Object.assign(Object.assign({}, target.data), target)[prop];
                if (typeof value === 'function') {
                    return ((...args) => {
                        const resultReturn = (result) => result instanceof Return ? proxy : result;
                        const result = value(...args);
                        return result instanceof Promise
                            ? result.then(resultReturn)
                            : resultReturn(result);
                    });
                }
                return value;
            }
        });
        return proxy;
    }
}
exports.Everything = Everything;
// public isKey(key: keyof (typeof this & T)): key is keyof typeof this {
//     return key in this
// }
//
// public isDataKey(key: keyof (typeof this & T)): key is keyof T {
//     return key in this.data
// }
Everything.Constructor = Everything;
class List {
    constructor() {
        this.after = null;
        this.dist = null;
        this.modhash = '';
        this.geo_filter = null;
        this.children = [];
        this.before = null;
    }
    static isGroup(everything) {
        //TODO: Ensure this works AND is the best way to go about it.
        return everything.data instanceof Group;
    }
    toAutocompleteV1() {
        return {
            //TODO: Figure out a better way to go about this.
            subreddits: this.children.filter(List.isGroup).map((group) => {
                var _a, _b, _c, _d, _e, _f, _g, _h, _j;
                return ({
                    numSubscribers: (_a = group.data.subscribers) !== null && _a !== void 0 ? _a : 0,
                    name: (_b = group.data.display_name) !== null && _b !== void 0 ? _b : '',
                    id: (_c = group.data.name) !== null && _c !== void 0 ? _c : '',
                    primaryColor: (_d = group.data.primary_color) !== null && _d !== void 0 ? _d : '',
                    communityIcon: (_e = group.data.community_icon) !== null && _e !== void 0 ? _e : '',
                    icon: (_f = group.data.icon_img) !== null && _f !== void 0 ? _f : '',
                    allowedPostTypes: {
                        images: (_g = group.data.allow_images) !== null && _g !== void 0 ? _g : false,
                        //TODO: Figure out where this is set
                        text: true,
                        videos: (_h = group.data.allow_videos) !== null && _h !== void 0 ? _h : false,
                        //TODO: Figure out where this is set
                        links: true,
                        //TODO: Is this correct?
                        spoilers: (_j = group.data.spoilers_enabled) !== null && _j !== void 0 ? _j : false
                    }
                });
            })
        };
    }
}
exports.List = List;
class MoreComments {
    constructor() {
        this.count = 0;
        this.name = '';
        this.id = '';
        this.parent_id = '';
        this.depth = 0;
        this.children = [];
    }
}
exports.MoreComments = MoreComments;
class GroupBase extends MarkdownBase {
    constructor() {
        super(...arguments);
        this.restrict_posting = false;
        this.user_is_banned = null;
        this.free_form_reports = false;
        this.user_is_muted = null;
        this.display_name = '';
        this.header_img = '';
        this.title = '';
        this.icon_size = null;
        this.primary_color = '';
        this.icon_img = '';
        this.display_name_prefixed = '';
        this.subscribers = 0;
        this.name = '';
        this.quarantine = false;
        this.public_description = '';
        this.community_icon = '';
        this.header_size = null;
        this.key_color = '';
        this.user_is_subscriber = null;
        this.allowed_media_in_comments = null;
        this.submit_text_label = '';
        this.link_flair_position = '';
        this.accept_followers = false;
        this.link_flair_enabled = false;
        this.disable_contributor_requests = false;
        this.subreddit_type = '';
        this.banner_img = '';
        this.show_media = false;
        this.user_is_moderator = null;
        this.description = '';
        this.submit_link_label = '';
        this.restrict_commenting = false;
        this.url = '';
        this.banner_size = null;
        this.user_is_contributor = null;
    }
}
exports.GroupBase = GroupBase;
const GroupMarkdownFields = ['submit_text', 'description', 'public_description'];
class Group extends GroupBase {
    constructor() {
        super(...arguments);
        this.markdownFields = GroupMarkdownFields;
        this.user_flair_background_color = null;
        this.submit_text_html = '';
        this.wiki_enabled = false;
        this.user_can_flair_in_sr = null;
        this.allow_galleries = false;
        this.active_user_count = 0;
        this.accounts_active = 0;
        this.public_traffic = false;
        this.videostream_links_count = 0;
        this.hide_ads = false;
        this.prediction_leaderboard_entry_type = '';
        this.emojis_enabled = false;
        this.advertiser_category = '';
        this.comment_score_hide_mins = 0;
        this.allow_predictions = false;
        this.user_has_favorited = null;
        this.user_flair_template_id = null;
        this.banner_background_image = '';
        this.original_content_tag_enabled = false;
        this.community_reviewed = false;
        this.submit_text = '';
        this.description_html = '';
        this.spoilers_enabled = false;
        this.comment_contribution_settings = new CommentContributionSettings();
        this.allow_talks = false;
        this.user_flair_position = '';
        this.all_original_content = false;
        this.has_menu_widget = false;
        this.is_enrolled_in_new_modmail = null;
        this.can_assign_user_flair = false;
        this.created = 0;
        this.wls = 6;
        this.show_media_preview = false;
        this.submission_type = '';
        this.allow_videogifs = false;
        this.should_archive_posts = false;
        this.user_flair_type = '';
        this.allow_polls = false;
        this.collapse_deleted_comments = false;
        this.emojis_custom_size = null;
        this.public_description_html = '';
        this.allow_videos = false;
        this.is_crosspostable_subreddit = false;
        this.notification_level = null;
        this.should_show_media_in_comments_setting = false;
        this.can_assign_link_flair = false;
        this.accounts_active_is_fuzzed = false;
        this.allow_prediction_contributors = false;
        this.user_sr_flair_enabled = null;
        this.user_flair_enabled_in_sr = false;
        this.allow_chat_post_creation = false;
        this.allow_discovery = false;
        this.user_sr_theme_enabled = false;
        this.suggested_comment_sort = null;
        this.user_flair_text = null;
        this.banner_background_color = '';
        this.id = '';
        this.over18 = false;
        this.header_title = '';
        this.is_chat_post_feature_enabled = false;
        this.user_flair_text_color = null;
        this.user_flair_css_class = null;
        this.allow_images = false;
        this.lang = '';
        this.whitelist_status = 'all_ads';
        this.created_utc = 0;
        this.mobile_banner_image = '';
        this.allow_predictions_tournament = false;
    }
}
exports.Group = Group;
class CommentContributionSettings {
}
exports.CommentContributionSettings = CommentContributionSettings;
class User {
    constructor() {
        this.is_employee = false;
        this.is_friend = false;
        this.subreddit = new Subreddit();
        this.snoovatar_size = null;
        this.awardee_karma = 0;
        this.id = '';
        this.verified = false;
        this.is_gold = false;
        this.is_mod = false;
        this.awarder_karma = 0;
        this.has_verified_email = false;
        this.icon_img = '';
        this.hide_from_robots = false;
        this.link_karma = 0;
        this.is_blocked = false;
        this.total_karma = 0;
        this.pref_show_snoovatar = false;
        this.name = '';
        this.created = 0;
        this.created_utc = 0;
        this.snoovatar_img = '';
        this.comment_karma = 0;
        this.accept_followers = false;
        this.has_subscribed = false;
    }
}
exports.User = User;
class Subreddit extends GroupBase {
    constructor() {
        super(...arguments);
        this.markdownFields = [];
        this.default_set = false;
        this.icon_color = '';
        this.previous_names = null;
        this.over_18 = false;
        this.is_default_icon = false;
        this.is_default_banner = false;
    }
}
exports.Subreddit = Subreddit;
class PostBase extends MarkdownBase {
    constructor() {
        super(...arguments);
        this.approved_at_utc = null;
        this.subreddit = '';
        this.user_reports = [];
        this.saved = false;
        this.mod_reason_title = null;
        this.gilded = 0;
        this.subreddit_name_prefixed = '';
        this.downs = 0;
        this.top_awarded_type = null;
        this.name = '';
        this.author_flair_background_color = '';
        this.subreddit_type = 'public';
        this.ups = 0;
        this.total_awards_received = 0;
        this.author_flair_template_id = null;
        this.author_fullname = '';
        this.can_mod_post = false;
        this.score = 0;
        this.approved_by = null;
        this.author_premium = false;
        this.edited = false;
        this.author_flair_css_class = '';
        this.author_flair_richtext = [];
        this.gildings = {};
        this.mod_note = null;
        this.created = 0;
        this.banned_by = null;
        this.author_flair_type = 'text';
        this.likes = null;
        this.banned_at_utc = null;
        this.archived = false;
        this.no_follow = false;
        this.all_awardings = [];
        this.awarders = [];
        this.can_gild = false;
        this.locked = false;
        this.author_flair_text = '';
        this.treatment_tags = [];
        this.num_reports = null;
        this.distinguished = null;
        this.subreddit_id = '';
        this.author_is_blocked = false;
        this.mod_reason_by = null;
        this.removal_reason = null;
        this.id = '';
        this.report_reasons = null;
        this.author = '';
        this.send_replies = true;
        this.author_patreon_flair = false;
        this.author_flair_text_color = '';
        this.permalink = '';
        this.stickied = false;
        this.created_utc = 0;
        this.mod_reports = [];
    }
}
exports.PostBase = PostBase;
const PostMarkdownFields = ['selftext'];
class Post extends PostBase {
    constructor() {
        super(...arguments);
        this.markdownFields = PostMarkdownFields;
        this.selftext = '';
        this.clicked = false;
        this.title = '';
        this.link_flair_richtext = [];
        this.hidden = false;
        this.pwls = 6;
        this.link_flair_css_class = '';
        this.thumbnail_height = null;
        this.parent_whitelist_status = 'all_ads';
        this.hide_score = false;
        this.quarantine = false;
        this.link_flair_text_color = 'dark';
        this.upvote_ratio = 0;
        this.media_embed = {};
        this.thumbnail_width = null;
        this.is_original_content = false;
        this.secure_media = null;
        this.is_reddit_media_domain = false;
        this.is_meta = false;
        this.category = null;
        this.secure_media_embed = {};
        this.link_flair_text = null;
        this.is_created_from_ads_ui = false;
        this.thumbnail = '';
        this.post_hint = '';
        this.content_categories = null;
        this.is_self = false;
        this.link_flair_type = 'text';
        this.wls = 6;
        this.removed_by_category = null;
        this.domain = '';
        this.allow_live_comments = false;
        this.selftext_html = null;
        this.suggested_sort = null;
        this.view_count = null;
        this.is_crosspostable = false;
        this.pinned = false;
        this.over_18 = false;
        this.preview = undefined;
        this.media_only = false;
        this.spoiler = false;
        this.visited = false;
        this.removed_by = null;
        this.link_flair_background_color = '';
        this.is_robot_indexable = false;
        this.num_duplicates = 0;
        this.discussion_type = null;
        this.num_comments = 0;
        this.media = null;
        this.contest_mode = false;
        this.whitelist_status = 'all_ads';
        this.url = '';
        this.subreddit_subscribers = 0;
        this.num_crossposts = 0;
        this.is_video = false;
        this.buildMetadata = (...args_1) => __awaiter(this, [...args_1], void 0, function* ({ headers } = {}) {
            var _a;
            if (!this.is_self) {
                try {
                    const { result: metadata } = yield (0, open_graph_scraper_1.default)({ url: this.url, fetchOptions: { headers } });
                    this.title || (this.title = metadata.ogTitle || '');
                    if ((_a = metadata.ogImage) === null || _a === void 0 ? void 0 : _a.length) {
                        const preview = {
                            images: metadata.ogImage.map(image => {
                                const width = Number(image.width) || 1200;
                                const height = Number(image.height) || 630;
                                return {
                                    source: {
                                        url: image.url,
                                        width,
                                        height
                                    },
                                    resolutions: [
                                        {
                                            url: image.url,
                                            width,
                                            height
                                        }
                                    ],
                                    variants: {},
                                    id: image.url
                                };
                            }),
                            enabled: true
                        };
                        this.thumbnail = metadata.ogImage[0].url;
                        this.preview = preview;
                    }
                }
                catch (e) { }
            }
            return new Return.Parent();
        });
    }
}
exports.Post = Post;
class LinkFlairRichtextEntity {
    constructor() {
        this.e = '';
        this.t = '';
    }
}
exports.LinkFlairRichtextEntity = LinkFlairRichtextEntity;
class Preview {
    constructor() {
        this.images = [];
        this.enabled = false;
    }
}
exports.Preview = Preview;
class ImagesEntity {
    constructor() {
        this.source = new ImageSource();
        this.resolutions = [];
        this.variants = {};
        this.id = '';
    }
}
exports.ImagesEntity = ImagesEntity;
class ImageSource {
    constructor() {
        this.url = '';
        this.width = 0;
        this.height = 0;
    }
}
exports.ImageSource = ImageSource;
const CommentMarkdownFields = ['body'];
class Comment extends PostBase {
    constructor() {
        super(...arguments);
        this.markdownFields = CommentMarkdownFields;
        this.comment_type = null;
        this.replies = '';
        this.collapsed_reason_code = null;
        this.parent_id = '';
        this.collapsed = false;
        this.body = '';
        this.is_submitter = false;
        this.body_html = '';
        this.collapsed_reason = null;
        this.associated_award = null;
        this.unrepliable_reason = null;
        this.score_hidden = false;
        this.link_id = '';
        this.controversiality = 0;
        this.depth = 0;
        this.collapsed_because_crowd_control = null;
    }
}
exports.Comment = Comment;
class AutocompleteV1 {
    constructor() {
        this.subreddits = [];
    }
}
exports.AutocompleteV1 = AutocompleteV1;
class AutocompleteV1Subreddit {
    constructor() {
        this.numSubscribers = 0;
        this.name = '';
        this.allowedPostTypes = new AllowedPostTypes();
        this.id = '';
        this.primaryColor = '';
        this.communityIcon = '';
        this.icon = '';
    }
}
exports.AutocompleteV1Subreddit = AutocompleteV1Subreddit;
class AllowedPostTypes {
    constructor() {
        this.images = false;
        this.text = false;
        this.videos = false;
        this.links = false;
        this.spoilers = false;
    }
}
exports.AllowedPostTypes = AllowedPostTypes;
function assign(target, ...sources) {
    for (const source of sources) {
        for (const key of Object.keys(source)) {
            const val = source[key];
            if (val !== undefined) {
                target[key] = val;
            }
        }
    }
    return target;
}
