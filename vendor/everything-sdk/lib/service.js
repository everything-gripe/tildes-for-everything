"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BaseService = exports.Success = exports.ServiceOptions = exports.Unimplemented = exports.SearchType = exports.UserDetail = void 0;
var UserDetail;
(function (UserDetail) {
    UserDetail["Overview"] = "overview";
    UserDetail["Submitted"] = "submitted";
    UserDetail["Comments"] = "comments";
    UserDetail["Upvoted"] = "upvoted";
    UserDetail["Downvoted"] = "downvoted";
    UserDetail["Hidden"] = "hidden";
    UserDetail["Saved"] = "saved";
    UserDetail["Gilded"] = "gilded";
})(UserDetail || (exports.UserDetail = UserDetail = {}));
var SearchType;
(function (SearchType) {
    SearchType["Group"] = "sr";
    SearchType["Post"] = "link";
    SearchType["User"] = "user";
})(SearchType || (exports.SearchType = SearchType = {}));
class Unimplemented {
    constructor() {
        this.status = 400;
        this.message = 'Not Implemented';
    }
}
exports.Unimplemented = Unimplemented;
class ServiceOptions {
}
exports.ServiceOptions = ServiceOptions;
/** Reddit-shaped minimal success for void-like mutations. */
class Success {
    constructor() {
        this.ok = true;
    }
}
exports.Success = Success;
const unimplemented = () => Promise.resolve(new Unimplemented());
/** Default `IService` implementation; override methods adapters support. */
class BaseService {
    init(options) {
        this.options = options;
        return this;
    }
    getGroup(_getGroupOptions) {
        return unimplemented();
    }
    getPost(_getPostOptions) {
        return unimplemented();
    }
    getUser(_getUserOptions) {
        return unimplemented();
    }
    getPosts(_getPostsOptions) {
        return unimplemented();
    }
    getUserDetails(_getUserDetailsOptions) {
        return unimplemented();
    }
    getNestedComments(_getNestedCommentOptions) {
        return unimplemented();
    }
    autocomplete(_autocompleteOptions) {
        return unimplemented();
    }
    search(_searchOptions) {
        return unimplemented();
    }
    vote(_voteOptions) {
        return unimplemented();
    }
    save(_saveOptions) {
        return unimplemented();
    }
    hide(_hideOptions) {
        return unimplemented();
    }
    subscribe(_subscribeOptions) {
        return unimplemented();
    }
    submitPost(_submitPostOptions) {
        return unimplemented();
    }
    submitComment(_submitCommentOptions) {
        return unimplemented();
    }
    edit(_editOptions) {
        return unimplemented();
    }
    delete(_deleteOptions) {
        return unimplemented();
    }
    getMe() {
        return unimplemented();
    }
    getInbox(_getInboxOptions) {
        return unimplemented();
    }
    markRead(_markReadOptions) {
        return unimplemented();
    }
}
exports.BaseService = BaseService;
