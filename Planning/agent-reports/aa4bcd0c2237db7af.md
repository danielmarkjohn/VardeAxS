# Agent report `aa4bcd0c2237db7af`

> Extracted from the subagent transcript at checkpoint time.
> **Task opened with:** In the repo <reference-repo>, explore the installed node_modules type definitions for the Cratis Arc packages to map their public API surface. Be very thorough.  Look at (paths …

---

# Cratis Arc — Installed Package API Surface Reference

All packages live under `<reference-repo>/node_modules/@cratis/`. There is **no `Source/Core/node_modules/`** — everything is hoisted to the repo root. **`@cratis/applications` is not installed** (it does not exist in this tree).

Installed versions (consumed by `Source/Core/package.json` and `Source/Lobby/package.json`):
`@cratis/arc@21.0.0`, `@cratis/arc.react@21.0.0`, `@cratis/arc.react.mvvm@21.0.0`, `@cratis/arc.vite@21.0.0`, `@cratis/components@2.5.2`, `@cratis/fundamentals@7.17.1`. Also present: `@cratis/eslint-config@7.17.1`, `@cratis/eslint-plugin-arc@21.0.0`, `@cratis/eslint-plugin-components@2.5.2`.

Every package ships `dist/esm/**/*.d.ts` (types), `dist/cjs` (require), plus raw `.ts`/`.tsx` sources at the package root.

---

## 1. `@cratis/arc` (21.0.0)

`<reference-repo>/node_modules/@cratis/arc/package.json`

Subpath exports: `.`, `./commands`, `./identity`, `./messaging`, `./queries`, `./validation`, `./reflection`, `./package.json`. (No `./helpers`, no wildcard.)

Root `index.d.ts` re-exports `joinPaths`, `deepEqual`, `Globals`, `ICanBeConfigured`, `GetHttpHeaders`, `EventSourceFactory`, and namespaces `commands, identity, messaging, queries, validation, reflection`.

### 1.1 Commands — `dist/esm/commands/`

`commands/Command.d.ts`:
```ts
export declare abstract class Command<TCommandContent = object, TCommandResponse = object> implements ICommand<TCommandContent, TCommandResponse> {
    readonly _responseType: Constructor;
    readonly _isResponseTypeEnumerable: boolean;
    abstract readonly route: string;
    readonly validation?: CommandValidator<any>;
    readonly roles: string[];
    abstract readonly propertyDescriptors: PropertyDescriptor[];
    abstract get requestParameters(): string[];
    constructor(_responseType: Constructor | undefined, _isResponseTypeEnumerable: boolean);
    setMicroservice(microservice: string): void;
    setApiBasePath(apiBasePath: string): void;
    setOrigin(origin: string): void;
    setHttpHeadersCallback(callback: GetHttpHeaders): void;
    execute(allowedSeverity?: ValidationResultSeverity, ignoreWarnings?: boolean): Promise<CommandResult<TCommandResponse>>;
    validate(): Promise<CommandResult<TCommandResponse>>;
    validateClientSide(): CommandResult<TCommandResponse>;
    clear(): void;
    setInitialValues(values: TCommandContent): void;
    setInitialValuesFromCurrentValues(): void;
    revertChanges(): void;
    get hasChanges(): boolean;
    propertyChanged(property: string): void;
    onPropertyChanged(callback: PropertyChanged, thisArg: object): void;
}
```

`commands/ICommand.d.ts`: `export type PropertyChanged = (property: string) => void;` and `export interface ICommand<TCommandContent = object, TCommandResponse = object> extends ICanBeConfigured` (same members as above minus the setters/ctor).

`commands/CommandResult.d.ts`:
```ts
export declare class CommandResult<TResponse = object> implements ICommandResult<TResponse> {
    static empty: CommandResult;
    static failed: (exceptionMessages: string[]) => CommandResult;
    static validationFailed: (validationResults: ValidationResult[]) => CommandResult;
    readonly correlationId: Guid;
    readonly isSuccess: boolean;
    readonly isAuthorized: boolean;
    readonly isValid: boolean;
    readonly hasExceptions: boolean;
    readonly validationResults: ValidationResult[];
    readonly exceptionMessages: string[];
    readonly exceptionStackTrace: string;
    readonly authorizationFailureReason: string;
    readonly response?: TResponse;
    constructor(result: ServerCommandResult, responseInstanceType: Constructor | undefined, isResponseTypeEnumerable: boolean);
    onSuccess(callback: OnSuccess): CommandResult<TResponse>;
    onFailed(callback: OnFailed<TResponse>): CommandResult<TResponse>;
    onException(callback: OnException): CommandResult<TResponse>;
    onUnauthorized(callback: OnUnauthorized): CommandResult<TResponse>;
    onValidationFailure(callback: OnValidationFailure): CommandResult<TResponse>;
}
```
Callback types (module-local, **not exported**): `OnSuccess`, `OnFailed<TResponse>`, `OnException = (messages: string[], stackTrace: string) => void`, `OnUnauthorized = () => void`, `OnValidationFailure = (validationResults: ValidationResult[]) => void`.

`commands/ICommandResult.d.ts`: `export interface ICommandResult<TResponse = object>` — same readonly fields.

`commands/CommandResults.d.ts`: `export declare class CommandResults implements ICommandResult` with `constructor(_commandResultsPerCommand: Map<Command, CommandResult>)`, getters `isSuccess/isAuthorized/isValid/hasExceptions/validationResults/exceptionMessages/authorizationFailureReason/exceptionStackTrace`, plus `isAnyFalse(callback: GetSpecificState): boolean` / `isAnyTrue(...)`.

`commands/CommandValidator.d.ts`:
```ts
export declare abstract class CommandValidator<T = object> extends Validator<T> {
    validate(command: T): ValidationResult[];
}
```

### 1.2 Validation — `dist/esm/validation/`

`validation/Validator.d.ts` (the rule-builder entry point):
```ts
export declare class Validator<T = object> {
    ruleFor<TProperty>(propertyAccessor: (instance: T) => TProperty): RuleBuilder<T, TProperty>;
    validate(instance: T): ValidationResult[];
    get isValid(): boolean;
    isValidFor(instance: T): boolean;
}
```

`validation/RuleBuilder.d.ts`:
```ts
export declare class RuleBuilder<T, TProperty> {
    constructor(propertyValidator: PropertyValidator<T>, _propertyAccessor: (instance: T) => TProperty);
    addRule(rule: IValidationRule<T>): RuleBuilder<T, TProperty>;
    withMessage(message: string): RuleBuilder<T, TProperty>;
}
```

`validation/RuleBuilderExtensions.d.ts` — the fluent rules, declared as standalone functions **and** merged onto `RuleBuilder` via declaration merging:
```ts
declare module './RuleBuilder' {
    interface RuleBuilder<T, TProperty> {
        notEmpty(): RuleBuilder<T, TProperty>;
        notNull(): RuleBuilder<T, TProperty>;
        minLength(length: number): RuleBuilder<T, TProperty>;
        maxLength(length: number): RuleBuilder<T, TProperty>;
        length(min: number, max: number): RuleBuilder<T, TProperty>;
        emailAddress(): RuleBuilder<T, TProperty>;
        phone(): RuleBuilder<T, TProperty>;
        url(): RuleBuilder<T, TProperty>;
        matches(pattern: RegExp, errorMessage?: string): RuleBuilder<T, TProperty>;
        greaterThan(threshold: number): RuleBuilder<T, TProperty>;
        greaterThanOrEqual(threshold: number): RuleBuilder<T, TProperty>;
        lessThan(threshold: number): RuleBuilder<T, TProperty>;
        lessThanOrEqual(threshold: number): RuleBuilder<T, TProperty>;
    }
}
```
Note the free functions are typed more narrowly than the merged interface, e.g. `export declare function maxLength<T>(this: RuleBuilder<T, string>, length: number): RuleBuilder<T, string>;`

`validation/ValidationResult.d.ts`:
```ts
export declare class ValidationResult {
    readonly severity: ValidationResultSeverity;
    readonly message: string;
    readonly members: string[];
    readonly state: any;
    readonly reason: ValidationResultReason;
    constructor(severity: ValidationResultSeverity, message: string, members: string[], state: any, reason?: ValidationResultReason);
}
```

```ts
// validation/ValidationResultSeverity.d.ts
export declare enum ValidationResultSeverity { Unknown = 0, Information = 1, Warning = 2, Error = 3 }

// validation/ValidationResultReason.d.ts  (const object + string type alias)
export declare const ValidationResultReason: {
    readonly Rule: 'rule';
    readonly ConcurrencyViolation: 'concurrencyViolation';
    readonly ConstraintViolation: 'constraintViolation';
    readonly ValidatorFailed: 'validatorFailed';
    readonly DependencyUnavailable: 'dependencyUnavailable';
    readonly MalformedRequest: 'malformedRequest';
};
export type ValidationResultReason = string;
```

Others: `IValidationRule<T>` (`validate(instance: T, propertyName: string): ValidationResult[]`), `abstract class PropertyRule<T, TProperty> implements IValidationRule<T>` (with `withMessage(message: string): this` and `protected abstract isValid(value: TProperty, instance: T): boolean`), `PropertyValidator<T>`. Concrete rules in `validation/rules/`: `NotEmptyRule<T>`, `NotNullRule<T>`, `MinLengthRule<T>`, `MaxLengthRule<T>`, `LengthRule<T>`, `EmailRule<T>`, `RegexRule<T>`, `PhoneRule<T>`, `UrlRule<T>`, `GreaterThanRule<T>`, `GreaterThanOrEqualRule<T>`, `LessThanRule<T>`, `LessThanOrEqualRule<T>`.

Gotcha: `validation/index.d.ts` does **not** re-export `./rules/PhoneRule` or `./rules/UrlRule` (only the free `phone()`/`url()` builder methods are reachable).

### 1.3 Queries — `dist/esm/queries/`

```ts
// QueryFor.d.ts
export declare abstract class QueryFor<TDataType, TParameters = object> implements IQueryFor<TDataType, TParameters> {
    readonly modelType: Constructor;
    readonly enumerable: boolean;
    abstract readonly route: string;
    readonly queryName?: string;
    readonly validation?: QueryValidator<any>;
    readonly roles: string[];
    abstract readonly parameterDescriptors: ParameterDescriptor[];
    abstract get requiredRequestParameters(): string[];
    abstract defaultValue: TDataType;
    abortController?: AbortController;
    sorting: Sorting;
    paging: Paging;
    parameters: TParameters | undefined;
    constructor(modelType: Constructor, enumerable: boolean);
    setMicroservice(microservice: string): void;
    setApiBasePath(apiBasePath: string): void;
    setOrigin(origin: string): void;
    setHttpHeadersCallback(callback: GetHttpHeaders): void;
    setHttpMethod(method: QueryHttpMethod): void;
    perform(args?: TParameters): Promise<QueryResult<TDataType>>;
}
```

```ts
// ObservableQueryFor.d.ts
export declare abstract class ObservableQueryFor<TDataType, TParameters = object> implements IObservableQueryFor<TDataType, TParameters> {
    abstract readonly route: string;
    abstract readonly defaultValue: TDataType;
    readonly roles: string[];
    readonly validation?: QueryValidator<any>;
    readonly queryName?: string;
    abstract readonly parameterDescriptors: ParameterDescriptor[];
    abstract get requiredRequestParameters(): string[];
    sorting: Sorting;
    paging: Paging;
    constructor(modelType: Constructor, enumerable: boolean);
    dispose(): void;
    subscribe(callback: OnNextResult<QueryResult<TDataType>>, args?: TParameters): ObservableQuerySubscription<TDataType>;
    perform(args?: TParameters): Promise<QueryResult<TDataType>>;
    // + setMicroservice / setApiBasePath / setOrigin / setHttpHeadersCallback / setHttpMethod
}
```

```ts
// IQueryFor.d.ts
export interface IQueryFor<TDataType, TArguments = object> extends IQuery, IHaveParameters {
    readonly route: string;
    readonly requiredRequestParameters: string[];
    readonly defaultValue: TDataType;
    readonly roles: string[];
    get parameters(): TArguments | undefined;
    set parameters(value: TArguments);
    perform(args?: TArguments): Promise<QueryResult<TDataType>>;
}

// IObservableQueryFor.d.ts
export type OnNextResult<TDataType> = (data: TDataType) => void;
export interface IObservableQueryFor<TDataType, TArguments = object> extends IQuery, IHaveParameters {
    subscribe(callback: OnNextResult<QueryResult<TDataType>>, args?: TArguments): ObservableQuerySubscription<TDataType>;
    perform(args?: TArguments): Promise<QueryResult<TDataType>>;
    // + route / requiredRequestParameters / defaultValue / roles
}

// IChangeStreamFor.d.ts
export interface IChangeStreamFor<TDataType> extends IObservableQueryFor<TDataType[]> {}

// IQuery.d.ts
export interface IQuery extends ICanBeConfigured {
    setHttpMethod(method: QueryHttpMethod): void;
    get sorting(): Sorting; set sorting(value: Sorting);
    get paging(): Paging;   set paging(value: Paging);
}
```

```ts
// QueryResult.d.ts
export declare class QueryResult<TDataType = object> implements IQueryResult<TDataType> {
    static empty<TDataType>(defaultValue: TDataType): QueryResult<TDataType>;
    static validationFailed<TDataType>(validationResults: ValidationResult[], query: { readonly defaultValue: TDataType; readonly modelType: Constructor; readonly enumerable: boolean; }): QueryResult<TDataType>;
    static unauthorized<TDataType>(): QueryResult<TDataType>;
    static noSuccess: QueryResult;
    constructor(result: ServerQueryResult, instanceType: Constructor, enumerable: boolean);
    readonly data: TDataType;
    readonly paging: PagingInfo;
    readonly isSuccess: boolean;
    readonly isAuthorized: boolean;
    readonly isValid: boolean;
    readonly hasExceptions: boolean;
    readonly validationResults: ValidationResult[];
    readonly exceptionMessages: string[];
    readonly exceptionStackTrace: string;
    readonly changeSet?: ChangeSet<unknown>;
    get hasData(): boolean;
}
```

```ts
// QueryResultWithState.d.ts  — what all React query hooks return
export declare class QueryResultWithState<TDataType> implements IQueryResult<TDataType> {
    readonly data: TDataType;
    readonly paging: PagingInfo;
    readonly isSuccess: boolean;
    readonly isAuthorized: boolean;
    readonly isValid: boolean;
    readonly validationResults: ValidationResult[];
    readonly hasExceptions: boolean;
    readonly exceptionMessages: string[];
    readonly exceptionStackTrace: string;
    readonly isPerforming: boolean;
    readonly changeSet?: ChangeSet<unknown> | undefined;
    static empty<TDataType>(defaultValue: TDataType): QueryResultWithState<TDataType>;
    static initial<TDataType>(defaultValue: TDataType): QueryResultWithState<TDataType>;
    constructor(data: TDataType, paging: PagingInfo, isSuccess: boolean, isAuthorized: boolean, isValid: boolean, validationResults: ValidationResult[], hasExceptions: boolean, exceptionMessages: string[], exceptionStackTrace: string, isPerforming: boolean, changeSet?: ChangeSet<unknown> | undefined);
    get hasData(): boolean;
    static fromQueryResult<TDataType>(queryResult: QueryResult<TDataType>, isPerforming: boolean): QueryResultWithState<TDataType>;
}
```

```ts
// Sorting.d.ts
export declare class Sorting {
    readonly field: string;
    readonly direction: SortDirection;
    static none: Sorting;
    constructor(field: string, direction: SortDirection);
    get hasSorting(): boolean;
}
// SortDirection.d.ts
export declare enum SortDirection { unspecified = 0, ascending = 1, descending = 2 }

// Paging.d.ts
export declare class Paging {
    static noPaging: Paging;
    constructor(page?: number, pageSize?: number);
    page: number;
    pageSize: number;
    get hasPaging(): boolean;
}
// PagingInfo.d.ts
export declare class PagingInfo {
    static readonly noPaging: PagingInfo;
    constructor();
    page: number; size: number; totalItems: number; totalPages: number;
}

// ChangeSet.d.ts
export interface ChangeSet<T> {
    readonly added: T[];
    readonly replaced: T[];
    readonly removed: T[];
}
```

Sorting helpers: `class SortingActions { constructor(field: string); get ascending(): Sorting; get descending(): Sorting; }`, `class SortingActionsForQuery<TDataType, TArguments = object>` and `class SortingActionsForObservableQuery<TDataType, TArguments = object>` (both `constructor(field, query)`, `ascending(): Sorting`, `descending(): Sorting`).

Transport / infra also exported from `./queries`:
- `enum QueryHttpMethod { Get = "GET", Query = "QUERY", Auto = "AUTO" }`
- `enum QueryTransportMethod { WebSocket = "webSocket", ServerSentEvents = "serverSentEvents" }`
- `type QueryHttpMethodResolver = (context: QueryHttpMethodResolverContext) => QueryHttpMethod`, `lengthBasedQueryHttpMethod(options?: LengthBasedQueryHttpMethodOptions): QueryHttpMethodResolver`, `defaultQueryHttpMethodUrlThreshold = 2000`
- `buildQueryHttpRequest(method, options): { url: URL; init: RequestInit }`, `executeQueryHttpRequest(override, options): Promise<Response>`, `resetQueryHttpMethodResolution()`
- `class ObservableQuerySubscription<TDataType> { unsubscribe(): void }`
- `class QueryInstanceCache` (`buildKey`, `getOrCreate`, `acquire/release`, `getLastResult/setLastResult`, `addListener/removeListener`, `getDiagnosticsSnapshot()`, `dispose()`, `deferDispose()`)
- `abstract class IQueryProvider { abstract get<T extends IQuery>(queryType: Constructor<T>): T }` + `class QueryProvider`
- `abstract class QueryValidator<T = object> extends Validator<T> { validate(query: T): ValidationResult[] }`
- `reconcileQueryData<T>(previous: T, next: T): T`, `deserializeQueryModel<TDataType>(...)`, `deserializeQueryModels<TDataType>(...)`, `isPrimitiveModelType(...)`
- `type DataReceived<TDataType> = (data: QueryResult<TDataType>) => void`, `class ObservableQueryConnection<TDataType>`, `MultiplexedObservableQueryConnection<TDataType>`, `ObservableQueryMultiplexer`, `getOrCreateMultiplexer/resetSharedMultiplexer/getSharedMultiplexer`
- routes: `WS_HUB_ROUTE = "/.cratis/queries/ws"`, `SSE_SUBSCRIBE_ROUTE = "/.cratis/queries/sse/subscribe"`, `SSE_UNSUBSCRIBE_ROUTE = "/.cratis/queries/sse/unsubscribe"`
- `interface IObservableQueryDiagnostics` + `class ObservableQueryDiagnostics` + snapshot interfaces (`ObservableQueryDiagnosticsSnapshot`, `CacheDiagnostics`, `MultiplexerDiagnostics`, `HealthDiagnostics`, `TransportDiagnostics`, `OwnershipDiagnostics`)
- `interface IReconnectPolicy` + `class ReconnectPolicy`, `class HubConnectionKeepAlive`
- `enum WebSocketMessageType { Data, Ping, Pong }` + `type WebSocketMessage`

`queries/ValidateRequestArguments.d.ts` exists but is **not** re-exported from `queries/index.d.ts`.

### 1.4 Reflection — `dist/esm/reflection/`

```ts
export declare class PropertyDescriptor {
    readonly name: string;
    readonly type: Constructor;
    readonly isOptional: boolean;
    constructor(name: string, type: Constructor, isOptional?: boolean);
}

export declare class ParameterDescriptor {
    readonly name: string;
    readonly type: Constructor;
    readonly isEnumerable: boolean;
    constructor(name: string, type: Constructor, isEnumerable?: boolean);
}

export interface IHaveParameters { readonly parameterDescriptors: ParameterDescriptor[]; }

export declare const ParametersHelper: {
    collectParameterValues(instance: IHaveParameters): Record<string, unknown>;
};
```

### 1.5 Identity — `dist/esm/identity/`

```ts
export interface IIdentity<TDetails = object> {
    id: string; name: string; roles: string[]; details: TDetails; isSet: boolean;
    isInRole(role: string): boolean;
    refresh(): Promise<IIdentity<TDetails>>;
}

export declare abstract class IIdentityProvider {
    abstract getCurrent<TDetails extends object = object>(type?: Constructor<TDetails>): Promise<IIdentity<TDetails>>;
}

export declare class IdentityProvider extends IIdentityProvider {
    static readonly CookieName = ".cratis-identity";
    static httpHeadersCallback: GetHttpHeaders | undefined;
    static apiBasePath: string;
    static origin: string;
    static setHttpHeadersCallback(callback: GetHttpHeaders): void;
    static setApiBasePath(apiBasePath: string): void;
    static setOrigin(origin: string): void;
    static getCurrent<TDetails extends object = object>(type?: Constructor<TDetails>): Promise<IIdentity<TDetails>>;
    getCurrent<TDetails extends object = object>(type?: Constructor<TDetails>): Promise<IIdentity<TDetails>>;
    static refresh<TDetails extends object = object>(type?: Constructor<TDetails>): Promise<IIdentity<TDetails>>;
    static clearIdentityCookie(): void;
}

export type IdentityProviderResult = { id: string; name: string; roles: string[]; details: object; };
```

### 1.6 Globals / misc — `dist/esm/`

```ts
export declare enum ObservableQueryTransferMode { Delta = "delta", Full = "full" }
export interface IGlobals {
    microservice: string; apiBasePath: string; origin: string;
    microserviceHttpHeader: string; microserviceWSQueryArgument: string;
    queryTransportMethod: QueryTransportMethod;
    queryHttpMethod: QueryHttpMethod;
    queryHttpMethodResolver?: QueryHttpMethodResolver;
    queryConnectionCount: number;
    queryDirectMode: boolean;
    observableQueryTransferMode: ObservableQueryTransferMode;
    httpHeadersCallback: GetHttpHeaders;
    eventSourceFactory?: EventSourceFactory;
    queryCacheRetentionMs: number;
}
export declare const Globals: IGlobals;

export type GetHttpHeaders = () => HeadersInit;
export type EventSourceFactory = (url: string) => EventSource;
export interface ICanBeConfigured { setMicroservice(m): any; setApiBasePath(p): void; setOrigin(o): void; setHttpHeadersCallback(cb: GetHttpHeaders): void; }
export declare function joinPaths(...paths: any[]): string;
export declare const deepEqual: (obj1: any, obj2: any) => boolean;
export declare class UrlHelpers {
    static createUrlFrom(origin: string, apiBasePath: string, route: string): URL;
    static replaceRouteParameters<T extends object>(route: string, parameters?: T): { route: string; unusedParameters: Partial<T> };
    static buildQueryParams(unusedParameters: object, additionalParams?: Record<string, string | number>): URLSearchParams;
}
```
`UrlHelpers` is **not** re-exported by `index.d.ts` (file exists at `dist/esm/UrlHelpers.d.ts` only).

### 1.7 Messaging — `dist/esm/messaging/`
```ts
export type MessageHandler<T> = (message: T) => void;
export declare abstract class IMessenger {
    abstract bubbleToParent: boolean;
    abstract trickleDownToChildren: boolean;
    abstract publish<TMessage extends object>(message: TMessage): void;
    abstract subscribe<TMessage extends object>(type: Constructor<TMessage>, callback: MessageHandler<TMessage>): Subscription;
}
export declare class Messenger extends IMessenger { constructor(_parent?: Messenger | undefined); dispose(): void; /* ... */ }
export declare class Message { constructor(type: Constructor, content: object); }
```

---

## 2. `@cratis/arc.react` (21.0.0)

`<reference-repo>/node_modules/@cratis/arc.react/package.json`
Subpath exports: `.`, `./commands`, `./queries`, `./dialogs`, `./messaging`, `./identity`, `./stories`, `./package.json`.

### 2.1 Root `<Arc>` provider — `dist/esm/Arc.d.ts`
```ts
export interface ArcProps {
    children?: JSX.Element | JSX.Element[];
    microservice?: string;
    development?: boolean;
    origin?: string;
    basePath?: string;
    apiBasePath?: string;
    httpHeadersCallback?: GetHttpHeaders;
    eventSourceFactory?: EventSourceFactory;
    queryTransportMethod?: QueryTransportMethod;
    queryConnectionCount?: number;
    queryDirectMode?: boolean;
    observableQueryTransferMode?: ObservableQueryTransferMode;
    queryCacheRetentionMs?: number;
}
export declare const Arc: (props: ArcProps) => import("react").JSX.Element;
```
`ArcContext.d.ts`: `export declare const ArcContext: React.Context<ArcConfiguration>;` where `ArcConfiguration` adds `messenger?`, `queryVersion?`, `reconnectQueries?: () => void`, `observableQueryDiagnostics?: IObservableQueryDiagnostics` on top of the `ArcProps` fields.
`Bindings.d.ts`: `class Bindings { static initialize(microservice, apiBasePath?, origin?, httpHeadersCallback?, queryTransportMethod?, queryConnectionCount?, queryDirectMode?, observableQueryTransferMode?, eventSourceFactory?): void }`.
`WellKnownBindings.d.ts`: `{ microservice: string }`.

### 2.2 Query hooks — `dist/esm/queries/`

`useQuery.d.ts`:
```ts
export type PerformQuery<TArguments = object> = (args?: TArguments) => Promise<void>;

export declare function useQuery<TDataType, TQuery extends IQueryFor<TDataType>, TArguments = object>(
    query: Constructor<TQuery>, args?: TArguments, sorting?: Sorting, isEnabled?: boolean
): [QueryResultWithState<TDataType>, PerformQuery<TArguments>, SetSorting];

export declare function useQueryWithPaging<TDataType, TQuery extends IQueryFor<TDataType>, TArguments = object>(
    query: Constructor<TQuery>, paging: Paging, args?: TArguments, sorting?: Sorting, isEnabled?: boolean
): [QueryResultWithState<TDataType>, PerformQuery<TArguments>, SetSorting, SetPage, SetPageSize];
```

`useObservableQuery.d.ts`:
```ts
export declare function useObservableQuery<TDataType, TQuery extends IObservableQueryFor<TDataType>, TArguments = object>(
    query: Constructor<TQuery>, args?: TArguments, sorting?: Sorting, isEnabled?: boolean
): [QueryResultWithState<TDataType>, SetSorting];

export declare function useObservableQueryWithPaging<TDataType, TQuery extends IObservableQueryFor<TDataType>, TArguments = object>(
    query: Constructor<TQuery>, paging: Paging, args?: TArguments, sorting?: Sorting, isEnabled?: boolean
): [QueryResultWithState<TDataType>, SetSorting, SetPage, SetPageSize];
```
Note `useObservableQuery` has **no** `PerformQuery` element in the tuple — index 1 is `SetSorting`.

`useSuspenseQuery.d.ts`:
```ts
export declare function clearSuspenseQueryCache(): void;
export declare function useSuspenseQuery<TDataType, TQuery extends IQueryFor<TDataType>, TArguments = object>(query: Constructor<TQuery>, args?: TArguments, sorting?: Sorting, isEnabled?: boolean): [QueryResultWithState<TDataType>, PerformQuery<TArguments>, SetSorting];
export declare function useSuspenseQueryWithPaging<TDataType, TQuery extends IQueryFor<TDataType>, TArguments = object>(query: Constructor<TQuery>, paging: Paging, args?: TArguments, sorting?: Sorting, isEnabled?: boolean): [QueryResultWithState<TDataType>, PerformQuery<TArguments>, SetSorting, SetPage, SetPageSize];
```

`useSuspenseObservableQuery.d.ts`:
```ts
export declare function clearSuspenseObservableQueryCache(): void;
export declare function useSuspenseObservableQuery<TDataType, TQuery extends IObservableQueryFor<TDataType>, TArguments = object>(query: Constructor<TQuery>, args?: TArguments, sorting?: Sorting, isEnabled?: boolean): [QueryResultWithState<TDataType>, SetSorting];
export declare function useSuspenseObservableQueryWithPaging<TDataType, TQuery extends IObservableQueryFor<TDataType>, TArguments = object>(query: Constructor<TQuery>, paging: Paging, args?: TArguments, sorting?: Sorting, isEnabled?: boolean): [QueryResultWithState<TDataType>, SetSorting, SetPage, SetPageSize];
```

`useChangeStream.d.ts`:
```ts
export declare function useChangeStream<TDataType, TQuery extends IChangeStreamFor<TDataType>, TArguments = object>(
    query: Constructor<TQuery>, args?: TArguments, getKey?: (item: TDataType) => unknown, sorting?: Sorting, isEnabled?: boolean
): ChangeSet<TDataType>;
```

Setter types:
```ts
export type SetSorting  = (sorting: Sorting) => Promise<void>;   // queries/SetSorting.d.ts
export type SetPage     = (page: number) => Promise<void>;        // queries/SetPage.d.ts
export type SetPageSize = (pageSize: number) => Promise<void>;    // queries/SetPageSize.d.ts
```

`ObservableQueryWhen.d.ts`:
```ts
export declare class ObservableQueryWhen<TQuery extends IObservableQueryFor<TDataType>, TDataType, TArguments = object> {
    constructor(_query: Constructor<TQuery>, _isEnabled: boolean);
    use(args?: TArguments, sorting?: Sorting): [QueryResultWithState<TDataType>, SetSorting];
    useWithPaging(pageSize: number, args?: TArguments, sorting?: Sorting): [QueryResultWithState<TDataType>, SetSorting, SetPage, SetPageSize];
    useSuspense(args?: TArguments, sorting?: Sorting): [QueryResultWithState<TDataType>, SetSorting];
    useSuspenseWithPaging(pageSize: number, args?: TArguments, sorting?: Sorting): [QueryResultWithState<TDataType>, SetSorting, SetPage, SetPageSize];
}
```
`QueryWhen.d.ts` is the analogous class for `IQueryFor`, with `PerformQuery<TArguments>` as the second tuple element in all four methods.

Query components / errors:
```ts
export declare const QueryBoundary: ({ loadingFallback, children, ...errorBoundaryProps }: QueryBoundaryProps) => React.JSX.Element;
export interface QueryBoundaryProps extends QueryErrorBoundaryProps { loadingFallback?: ReactNode; }

export interface QueryErrorInfo { readonly error: Error; readonly isQueryFailed: boolean; readonly isQueryUnauthorized: boolean; reset(): void; }
export interface QueryErrorBoundaryProps { children: ReactNode; onError?: (info: QueryErrorInfo) => ReactNode; fallback?: ReactNode; }
export declare class QueryErrorBoundary extends Component<QueryErrorBoundaryProps, QueryErrorBoundaryState> { reset: () => void; }

export declare class QueryFailed extends Error { readonly exceptionMessages: string[]; readonly exceptionStackTrace: string; constructor(exceptionMessages: string[], exceptionStackTrace: string); }
export declare class QueryUnauthorized extends Error { constructor(); }
```

Query scopes:
```ts
export declare abstract class IQueryScope {
    abstract get parent(): IQueryScope | undefined;
    abstract get isPerforming(): boolean;
    abstract addChildScope(scope: IQueryScope): void;
    abstract notifyPerformingStarted(): void;
    abstract notifyPerformingCompleted(): void;
}
export declare const QueryScopeContext: React.Context<IQueryScope>;
export interface IQueryScopeProps { children?: JSX.Element | JSX.Element[]; setIsPerforming?: (isPerforming: boolean) => void; }
export declare const QueryScope: (props: IQueryScopeProps) => React.JSX.Element;
export declare function useQueryScope(): IQueryScope;
export declare const QueryInstanceCacheContext: React.Context<QueryInstanceCache>;
export declare class QueryScopeImplementation extends IQueryScope { /* ... */ }
```

### 2.3 Command hooks — `dist/esm/commands/`

`useCommand.d.ts`:
```ts
export type SetCommandValues<TCommandContent> = (command: TCommandContent) => void;
export type ClearCommandValues = () => void;

export declare function useCommand<TCommand extends Command<TCommandContent, TCommandResponse>, TCommandContent = object, TCommandResponse = object>(
    commandType: Constructor<TCommand>, initialValues?: TCommandContent
): [TCommand, SetCommandValues<TCommandContent>, ClearCommandValues];
```

`CommandScope.d.ts`:
```ts
export declare const CommandScopeContext: React.Context<ICommandScope>;
export type CommandScopeChanged = (hasChanges: boolean) => void;
export type CommandScopeExecute = () => Promise<Map<ICommand, CommandResult>>;
export type AddCommand = (command: ICommand) => void;
export interface ICommandScopeProps {
    children?: JSX.Element | JSX.Element[];
    setHasChanges?: CommandScopeChanged;
    setIsPerforming?: (isPerforming: boolean) => void;
    onBeforeExecute?: (command: ICommand) => void;
    onSuccess?: (command: ICommand, result: CommandResult) => void;
    onFailed?: (command: ICommand, result: CommandResult) => void;
    onException?: (command: ICommand, result: CommandResult) => void;
    onUnauthorized?: (command: ICommand, result: CommandResult) => void;
    onValidationFailure?: (command: ICommand, result: CommandResult) => void;
}
export declare const CommandScope: (props: ICommandScopeProps) => React.JSX.Element;
export declare function useCommandScope(): ICommandScope;   // useCommandScope.d.ts
```
`ICommandScope` (abstract class) exposes `parent`, `hasChanges`, `isPerforming`, `hasValidationFailures`, `hasExceptions`, `validationFailures: ReadonlyMap<ICommand, ValidationResult[]>`, `aggregatedValidationFailures: ReadonlyArray<ValidationResult>`, `exceptions: ReadonlyMap<ICommand, string[]>`, `aggregatedExceptions`, `addCommand`, `addQuery(query: IQueryFor<unknown, unknown>)`, `addChildScope`, `execute(): Promise<CommandResults>`, `revertChanges()`.

### 2.4 CommandForm — `dist/esm/commands/CommandForm/`
```ts
export declare function CommandForm<TCommand extends object = object, TResponse = object>(props: CommandFormProps<TCommand, TResponse>): React.ReactElement;
export declare namespace CommandForm { export { CommandFormColumnComponent as Column }; }

export interface CommandFormProps<TCommand extends object, TResponse = object> {
    command: Constructor<TCommand>;
    initialValues?: Partial<TCommand>;
    currentValues?: Partial<TCommand> | undefined;
    onFieldValidate?: (command: TCommand, fieldName: string, oldValue: unknown, newValue: unknown) => string | undefined;
    onFieldChange?: (command: TCommand, fieldName: string, oldValue: unknown, newValue: unknown, validationInfo?: FieldValidationInfo) => void;
    onBeforeExecute?: BeforeExecuteCallback<TCommand>;
    onSuccess?: (response: TResponse) => void;
    onFailed?: (commandResult: ICommandResult<TResponse>) => void;
    onException?: (messages: string[], stackTrace: string) => void;
    onUnauthorized?: () => void;
    onValidationFailure?: (validationResults: ValidationResult[]) => void;
    showTitles?: boolean; showErrors?: boolean;
    validateOn?: 'blur' | 'change' | 'both';
    validateAllFieldsOnChange?: boolean; validateOnInit?: boolean;
    autoServerValidate?: boolean; autoServerValidateThrottle?: number;
    fieldContainerComponent?: React.ComponentType<FieldContainerProps>;
    fieldDecoratorComponent?: React.ComponentType<FieldDecoratorProps>;
    errorDisplayComponent?: React.ComponentType<ErrorDisplayProps>;
    tooltipComponent?: React.ComponentType<TooltipWrapperProps>;
    errorClassName?: string; iconAddonClassName?: string;
    children?: React.ReactNode;
}
export declare const useCommandInstance: <TCommand = unknown>() => TCommand;
export declare const useSetCommandResult: () => (result: ICommandResult<unknown>) => void;
export declare const useCommandFormContext: <TCommand>() => CommandFormContextValue<TCommand>;
export type BeforeExecuteCallback<TCommand> = (values: TCommand) => TCommand;   // note: sync-only here
```
Field-authoring HOC (`asCommandFormField.d.ts`):
```ts
export interface WrappedFieldProps<TValue = unknown> { value: TValue; onChange: (valueOrEvent: TValue | unknown) => void; onBlur?: () => void; invalid: boolean; required: boolean; errors: string[]; }
export type CommandFormFieldComponentProps<TComponentProps extends WrappedFieldProps, TCommand = unknown> = Omit<TComponentProps, keyof WrappedFieldProps> & BaseCommandFormFieldProps<TCommand> & InjectedCommandFormFieldProps;
export declare function asCommandFormField<TComponentProps extends WrappedFieldProps<unknown>>(component: ComponentType<TComponentProps> | ((props: TComponentProps) => React.ReactElement), config: CommandFormFieldConfig<TComponentProps['value']>): <TCommand = unknown>(props: CommandFormFieldComponentProps<TComponentProps, TCommand>) => React.ReactElement;
```
Built-in unstyled fields (`commands/CommandForm/fields/`): `InputTextField`, `NumberField`, `CheckboxField`, `TextAreaField`, `SelectField` (from `DropdownField`), `RangeField` (from `SliderField`), `RadioButtonField<TAccessor>`, `RadioGroupField<TAccessor>`. Also `ValidationMessage<TCommand>(props: { value: (command: TCommand) => unknown })`, `CommandFormFields`, `markAsCommandFormField/Column`, `runCommandValidation`, `getPropertyNameFromAccessor`.

### 2.5 Dialogs — `dist/esm/dialogs/`
```ts
export declare enum DialogResult { None = 0, Yes = 1, No = 2, Ok = 3, Cancelled = 4 }
export declare enum DialogButtons { Ok = 1, OkCancel = 2, YesNo = 3, YesNoCancel = 4 }

export type CloseDialog<TResponse> = (result: DialogResult, response?: TResponse) => void;
export type DialogResponse<TResponse = object> = [DialogResult, TResponse?];
export type ShowDialog<TProps, TResponse = object> = (props?: TProps) => Promise<DialogResponse<TResponse>>;
export interface DialogProps<TResponse = object> { closeDialog: CloseDialog<TResponse>; }

export declare class DialogContextContent<TRequest, TResponse> {
    readonly request: TRequest;
    readonly closeDialog: CloseDialog<TResponse>;
    constructor(request: TRequest, closeDialog: CloseDialog<TResponse>);
}
export declare const DialogContext: React.Context<DialogContextContent<object, object>>;
export declare const useDialogContext: <TRequest = object, TResponse = object>() => DialogContextContent<TRequest, TResponse>;

export declare function useDialog<TResponse = object, TInput extends object = object>(
    DialogComponent: ComponentType<TInput>
): [FC<TInput>, ShowDialog<TInput, TResponse>, DialogContextContent<TInput, TResponse>];

export type ShowBusyIndicatorDialog = (title?: string, message?: string) => Promise<DialogResult>;
export type CloseBusyIndicatorDialog = () => void;
export declare const useBusyIndicator: (title?: string, message?: string) => [ShowBusyIndicatorDialog, CloseBusyIndicatorDialog];

export type ShowConfirmationDialog = (title?: string, message?: string, buttons?: DialogButtons) => Promise<DialogResult>;
export declare const useConfirmationDialog: (title?: string, message?: string, buttons?: DialogButtons) => [ShowConfirmationDialog];

export interface IDialogComponents {
    confirmation?: React.FC<ConfirmationDialogRequest>;
    showConfirmation: ShowDialog<ConfirmationDialogRequest>;
    busyIndicator?: React.FC<BusyIndicatorDialogRequest>;
    showBusyIndicator: ShowDialog<BusyIndicatorDialogRequest>;
    closeBusyIndicator: CloseDialog<object>;
}
export declare const DialogComponentsContext: React.Context<IDialogComponents>;
export declare const DialogComponents: (props: DialogComponentsProps) => React.JSX.Element;
export declare class ConfirmationDialogRequest { constructor(title: string, message: string, buttons: DialogButtons); }
export declare class BusyIndicatorDialogRequest { constructor(title: string, message: string); }
```

### 2.6 Identity — `dist/esm/identity/`
```ts
export interface IIdentityContext<TDetails = object> extends IIdentity<TDetails> { clearIdentity: () => void; }

export declare function useIdentity<TDetails = object>(defaultDetails?: TDetails | undefined | null): IIdentityContext<TDetails>;
export declare function useIdentity<TDetails = object>(type: Constructor<TDetails>, defaultDetails?: TDetails | undefined | null): IIdentityContext<TDetails>;

export interface IdentityProviderProps { children?: JSX.Element | JSX.Element[]; httpHeadersCallback?: GetHttpHeaders; detailsType?: Constructor; }
export declare const IdentityProvider: (props: IdentityProviderProps) => React.JSX.Element;
export declare const IdentityProviderContext: React.Context<{ identity: IIdentity; detailsConstructor?: Constructor; clearIdentity: () => void }>;
```

### 2.7 Messaging / Stories
```ts
export declare function useMessenger(): IMessenger;
export declare const useOnMessage: <TMessage extends object>(type: Constructor<TMessage>, callback: (message: TMessage) => void, filter?: (message: TMessage) => boolean) => void;
export declare const useSendMessage: () => (<TMessage extends object>(message: TMessage) => void);
export declare const MessengerScope: (props: IMessengerScopeProps) => React.JSX.Element;   // { children?, bubbleToParent?, trickleDownToChildren? }
```
`./stories` exports `StoryContainer`, `StorySection`, `StoryGrid`, `StoryDivider`, `StoryBadge`, `StoryContainerProps`, `BadgeVariant = 'success' | 'warning' | 'error' | 'info'`.

---

## 3. `@cratis/arc.react.mvvm` (21.0.0)

`<reference-repo>/node_modules/@cratis/arc.react.mvvm/package.json`
Subpath exports: `.`, `./browser`, `./messaging`, `./dialogs`. Root also re-exports `observer` from `mobx-react`.

```ts
// dist/esm/withViewModel.d.ts
export interface IViewContext<T, TProps = object> { viewModel: T; props: TProps; }
export declare function withViewModel<TViewModel extends object, TProps extends object = object>(
    viewModelType: Constructor<TViewModel>,
    targetComponent: FunctionComponent<IViewContext<TViewModel, TProps>>
): (props: TProps) => import("react").JSX.Element | null;
```
There is **no `useViewModel` hook** — `withViewModel` is the only entry point.

```ts
// dist/esm/MVVMContext.d.ts
export interface MVVMProps { children?: JSX.Element | JSX.Element[]; mobx?: MobxOptions; }
export declare const MVVMContext: React.Context<{}>;
export declare const MVVM: (props: MVVMProps) => React.JSX.Element;
```
`MobxOptions.d.ts`: `enforceActions?`, `computedRequiresReaction?`, `reactionRequiresObservable?`, `observableRequiresReaction?`, `isolateGlobalState?`, `disableErrorBoundaries?`, `safeDescriptors?`, `reactionScheduler?`, `useProxies?`.

ViewModel lifecycle contracts and DI param decorators:
```ts
export interface IHandleProps<T = object>      { handleProps(props: T): void; }
export interface IHandleParams<T = object>     { handleParams(params: T): void; }
export interface IHandleQueryParams<T = object>{ handleQueryParams(queryParams: T): void; }
export interface IViewModelDetached            { detached(): void; }

export declare function props(target: object, propertyKey: string | symbol | undefined, parameterIndex: number): void;
export declare function params(target: object, propertyKey: string | symbol | undefined, parameterIndex: number): void;
export declare function queryParams(target: object, propertyKey: string | symbol | undefined, parameterIndex: number): void;

export declare const WellKnownBindings: { queryParams: string; params: string; props: string };
export declare class Bindings { static initialize(): void; }
```

MVVM dialogs (`dist/esm/dialogs/`):
```ts
export declare function useDialog<TProps extends object = object, TResponse = object>(
    requestType: Constructor<TProps>, DialogComponent: ComponentType<TProps>
): [FC<TProps>, ShowDialog<TProps, TResponse>];

export declare abstract class IDialogs {
    abstract show<TRequest extends object, TResponse = object>(input: TRequest): Promise<DialogResponse<TResponse>>;
    abstract showConfirmation(title: string, message: string, buttons: DialogButtons): Promise<DialogResult>;
    abstract showBusyIndicator(title: string, message: string): BusyIndicator;
}
export declare class Dialogs extends IDialogs { constructor(_dialogMediatorHandler: IDialogMediatorHandler, dialogComponents: IDialogComponents); }
export declare class BusyIndicator { constructor(_closeDialog: CloseDialog<void>); close(): void; }

export type DialogRequest<TRequest extends object, TResponse> = (request: TRequest, closeDialog: CloseDialog<TResponse>) => void;
export declare class DialogRegistration<TRequest extends object, TResponse> { readonly requester; readonly resolver; }
export declare abstract class IDialogMediatorHandler { subscribe/hasSubscriber/show/getRegistration }
export declare class DialogMediatorHandler extends IDialogMediatorHandler { constructor(_parent?: IDialogMediatorHandler | null); }
export declare const DialogMediatorContext: React.Context<IDialogMediatorHandler>;
export declare const useDialogMediator: () => IDialogMediatorHandler;
export declare const DialogMediator: (props: DialogMediatorProps) => React.JSX.Element;
```
**Resolution gotcha:** `dist/esm/dialogs/Dialogs.d.ts` and `dist/esm/dialogs/IDialogs.d.ts` both do `import { DialogButtons } from '@cratis/arc.react/dialogs/DialogButtons';` — a deep import that is **not** in `@cratis/arc.react`'s `exports` map (only `./dialogs` is declared). This will fail under `moduleResolution: node16/nodenext/bundler` with strict export enforcement; it only resolves under classic `node` resolution.

Browser abstractions (`./browser`): `abstract class INavigation { abstract onUrlChanged(callback: UrlChangedCallback): void }`, `type UrlChangedCallback = (url: string, previousUrl: string) => void`, `class Navigation implements INavigation`, `abstract class ILocalStorage implements Storage`.

`./messaging` is a pure re-export of `@cratis/arc/messaging` (`IMessenger`, `MessageHandler`, `Messenger`, `Message`).

---

## 4. `@cratis/arc.vite` (21.0.0)

`<reference-repo>/node_modules/@cratis/arc.vite/dist/esm/`. Single export (`.`), two plugins:
```ts
export declare const EmitMetadataPlugin: ({ tsconfigPath, fileRegEx, contentRegEx }?: {
    contentRegEx?: RegExp | undefined; fileRegEx?: RegExp | undefined; tsconfigPath?: string | undefined;
}) => { name: string; enforce: 'pre'; transform(src: string, id: string): { code: string; map: null } | undefined };

export declare const AddQueryStringToReferences: (queryString: string) => {
    name: string; enforce: string; generateBundle(options: any, bundle: any): void;
};
```

---

## 5. `@cratis/fundamentals` (7.17.1)

`<reference-repo>/node_modules/@cratis/fundamentals/package.json`
Subpath exports: `.`, `./geospatial`, `./json`, `./reflection`.

```ts
// Constructor.d.ts
export type Constructor<T = any> = new (...args: any[]) => T;

// Guid.d.ts
export declare class Guid implements IEquatable {
    readonly bytes: number[] | Uint8Array | undefined;
    static readonly [typeKey] = "Guid";
    static readonly empty: Guid;
    constructor(bytes: number[] | Uint8Array | undefined);
    static create(): Guid;
    static parse(guid: string): Guid;
    static isGuid(value: string): boolean;
    static as<T extends Guid = Guid>(input: string | T): T;
    equals(other: object): boolean;
    toString(): string;
    toJSON(): string;
}

// DateOnly.d.ts
export declare class DateOnly {
    static readonly [typeKey] = "DateOnly";
    year: number; month: number; day: number;
    static from(year: number, month: number, day: number): DateOnly;
    static parse(value: string): DateOnly;
    static fromDate(date: Date): DateOnly;
    toDate(): Date; toString(): string;
    equals(other: DateOnly | undefined | null): boolean;
}

// TimeOnly.d.ts
export declare class TimeOnly {
    static readonly [typeKey] = "TimeOnly";
    hour: number; minute: number; second: number; millisecond: number;
    static from(hour: number, minute: number, second?: number, millisecond?: number): TimeOnly;
    static parse(value: string): TimeOnly;
    toString(): string;
    equals(other: TimeOnly | undefined | null): boolean;
}

// TimeSpan.d.ts — ticks/days/hours/minutes/seconds/milliseconds/microseconds/nanoseconds + total* variants
export declare class TimeSpan { static parse(value: string): TimeSpan; toString(): string; toJSON(): string; }

// ConceptAs.d.ts
export declare abstract class ConceptAs<T> {
    readonly value: T;
    static readonly [typeKey] = "ConceptAs";
    constructor(value: T);
    valueOf(): T; toString(): string;
}

// fieldDecorator.d.ts  — the `field` decorator
type fieldOptions = { enumerable?: boolean; derivatives?: Constructor[]; genericArguments?: Constructor[]; };
export declare function field(targetType: Constructor, enumerableOrOptions?: boolean | fieldOptions, derivatives?: Constructor[], genericArguments?: Constructor[]): (target: any, propertyKey: string) => void;

// Field.d.ts / Fields.d.ts
export declare class Field { constructor(name: string, type: Constructor, enumerable: boolean, derivatives: Constructor[], genericArguments: Constructor[]); }
export declare class Fields {
    static addFieldToType(target: Constructor, field: string, fieldType: Constructor, enumerable: boolean, derivatives: Constructor[], genericArguments: Constructor[]): void;
    static getFieldsForType(target: Constructor): Field[];
}

// derivedTypeDecorator.d.ts / DerivedType.d.ts
export declare function derivedType(identifier: string, targetType?: Constructor): (target: any) => void;
export declare class DerivedType { static set(...); static get(target: Constructor): string; static getDerivedTypesFor(targetType: Constructor): Constructor[]; }

// JsonSerializer.d.ts
export declare class JsonSerializer {
    static readonly DerivedTypeIdProperty: string;
    static registerConverter(converter: JsonConverter): void;
    static serialize(value: any): string;
    static deserialize<TResult extends object>(targetType: Constructor<TResult>, json: string): TResult;
    static deserializeArray<TResult extends object>(targetType: Constructor<TResult>, json: string): TResult[];
    static deserializeFromInstance<TResult extends object>(targetType: Constructor<TResult>, instance: any): TResult;
    static deserializeArrayFromInstance<TResult extends object>(targetType: Constructor<TResult>, instances: any): TResult[];
}

// Others
export interface IEquatable { equals(other: object): boolean; }
export type PropertyAccessor<T = object> = (instance: T) => any;
export declare class PropertyAccessorDescriptor { get accessor(); get segments(): readonly string[]; get path(): string; }
export declare class PropertyPathResolverProxyHandler implements ProxyHandler<any> { get property(); get segments(); get path(); }
export declare class ValueMap<TKey, TValue> { set(key,value): this; get(key): TValue | undefined; entries(): IterableIterator<[TKey, TValue]>; }
export declare const typeKey: unique symbol;
export declare const declaredTypeKey: (type: Constructor | undefined) => string | undefined;
export declare const typeKeyOf: (type: Constructor | undefined) => string | undefined;
export declare const conceptAsTypeKey = "ConceptAs";
export declare const valueMapTypeKey = "ValueMap";
export declare const registerModuleInstance: () => void;   // duplicateInstanceGuard.d.ts (not re-exported from index)
```

`./reflection` (`dist/esm/reflection.d.ts`) is a side-effect module declaring `global Reflect.defineMetadata/getMetadata/...` — imported by `@cratis/arc`'s root `index.d.ts`.

`./geospatial`: `Point(longitude, latitude)`, `LinearRing(coordinates: Point[])`, `LineString(coordinates: Point[])`, `Polygon(shell: LinearRing, holes?: LinearRing[])`.

`./json`: `abstract class JsonConverter<T = any> { abstract get type(): Constructor<T>; canConvert(typeToConvert: Constructor): boolean; abstract read(value: any): T; abstract write(value: T): any; }` plus concrete `DateJsonConverter`, `DateOnlyJsonConverter`, `GuidJsonConverter`, `TimeOnlyJsonConverter`, `TimeSpanJsonConverter`, `PointJsonConverter`, `LineStringJsonConverter`, `PolygonJsonConverter`, `ValueMapJsonConverter`.

---

## 6. `@cratis/components` (2.5.2)

`<reference-repo>/node_modules/@cratis/components/package.json`. Peer-depends on `@cratis/arc ^20.3.1` / `@cratis/arc.react ^20.3.1` — **the installed Arc is 21.0.0, so the peer range is unsatisfied**. Built on PrimeReact 10.9.8 + primeicons + framer-motion + pixi.js + allotment.

### Styles entries
```json
"./styles": "./dist/esm/tailwind-utilities.css",
"./tokens": "./dist/esm/tokens.css"
```
`sideEffects: ["**/*.css"]`. Additional per-component CSS is imported directly by the components (`TimeMachine.css`, `FilterPanel.css`, `Toolbar.css`, `ObjectNavigationalBar.css`, `Tooltip.css`, `FormElement.css`, `CommandStepper.css`, `PivotViewer.css`, `SchemaEditor.module.css`, ...).

### Subpath exports and what each exports
| Subpath | Exports |
|---|---|
| `.` | namespaces `CommandDialog, CommandStepper, CommandForm, Common, DataPage, DataTables, Dialogs, Dropdown, Filter, ObjectContentEditor, ObjectNavigationalBar, PivotViewer, SchemaEditor, TimeMachine, Toolbar, Types` + named `CratisComponentsProvider, cratisDefaults, mergeCratisComponentsConfig, CratisComponentsConfig, CratisComponentsProviderProps` |
| `./CommandDialog` | `CommandDialog`, `CommandStepper`, `CommandStepperContent`, `StepperCommandDialog`, `applyBeforeExecute`, `BeforeExecuteCallback` |
| `./CommandStepper` | direct file export of `CommandStepper` |
| `./CommandForm`, `./CommandForm/fields` | PrimeReact-backed fields: `InputTextField`, `NumberField`, `CheckboxField`, `TextAreaField`, `DropdownField`, `SliderField`, `CalendarField`, `ColorPickerField`, `MultiSelectField`, `ChipsField`, `RadioButtonField`, `RadioGroupField` |
| `./Common` | `CratisComponentsProvider`, `ErrorBoundary`, `IconDisplay`/`Icon`, `normalizeIconClass`, `Page`, `FormElement`, `Tooltip` |
| `./DataPage` | `DataPage` (with `.MenuItems`/`.Columns` statics), `MenuItem`, `MenuItems`, `Columns` |
| `./DataTables` | `DataTableForQuery`, `DataTableForObservableQuery` |
| `./Dialogs` | `Dialog`, `ConfirmationDialog`, `BusyIndicatorDialog` |
| `./Dropdown` | `Dropdown` (PrimeReact re-wrap) |
| `./Filter` | `FilterPanel`, `FilterEditor`, `RangeHistogramFilter`, `useFilterState`, `buildFilterValues`, `buildRangeValues` + types |
| `./ObjectContentEditor` | `ObjectContentEditor` |
| `./ObjectNavigationalBar` | `ObjectNavigationalBar` |
| `./PivotViewer` | `PivotViewer` (+ alias `PivotViewerOptimized`), `getPropertyPath`, `getValueByPath` + types |
| `./SchemaEditor` | `SchemaEditor` + `JsonSchema`/`TypeFormat` types |
| `./TimeMachine` | `TimeMachine`, `ReadModelView`, `EventsView`, `Properties` |
| `./Toolbar` | `Toolbar`, `ToolbarButton`, `ToolbarContext`, `ToolbarGroup`, `ToolbarSection`, `ToolbarSeparator`, `ToolbarFanOutItem`, `ToolbarFolder`, `ToolbarSlot`, `ToolbarSlotProvider`, `useToolbarSlot`, `ToolbarLayout` |
| `./types` | `JsonSchema`, `TypeFormat`, `DEFAULT_TYPE_FORMATS` |

Key signatures:
```ts
// Dialogs/Dialog.d.ts
export type CloseDialog = (result: DialogResult) => boolean | void | Promise<boolean> | Promise<void>;
export interface DialogProps { title: string; visible?: boolean; onClose?: CloseDialog; onConfirm?: ConfirmCallback; onCancel?: CancelCallback;
    buttons?: DialogButtons | ReactNode; children: ReactNode; width?: string; resizable?: boolean; isValid?: boolean; isBusy?: boolean;
    okLabel?/cancelLabel?/yesLabel?/noLabel?: string; className?: string; pt?; ptOptions?; unstyled?: boolean; }
export declare const Dialog: (props: DialogProps) => JSX.Element;

// CommandDialog/CommandDialog.d.ts
export interface CommandDialogProps<TCommand extends object, TResponse = object>
    extends Omit<CommandFormProps<TCommand, TResponse>, 'children' | 'onBeforeExecute'>, Omit<DialogProps, 'children'> {
    onBeforeExecute?: BeforeExecuteCallback<TCommand>;   // here: (values) => TCommand | Promise<TCommand>
    children?: React.ReactNode;
}
export declare const CommandDialog: {
    <TCommand extends object = object, TResponse = object>(props: CommandDialogProps<TCommand, TResponse>): React.JSX.Element;
    Column: { ({ children }: { children: React.ReactNode }): React.JSX.Element; displayName: string };
};

// DataTables/DataTableForQuery.d.ts
export declare const DataTableForQuery: <TQuery extends IQueryFor<TDataType, TArguments>, TDataType extends object, TArguments extends object>(props: DataTableForQueryProps<TQuery, TDataType, TArguments>) => JSX.Element;
// DataTables/DataTableForObservableQuery.d.ts — same shape against IObservableQueryFor

// DataPage/DataPage.d.ts
declare const DataPage: {
    <TQuery extends IQueryFor<TDataType> | IObservableQueryFor<TDataType, TArguments>, TDataType extends object, TArguments extends object>(props: DataPageProps<TQuery, TDataType, TArguments>): React.JSX.Element;
    MenuItems: ({ children }: MenuItemsProps) => React.JSX.Element;
    Columns: ({ children }: ColumnProps) => React.JSX.Element;
};

// Common/CratisComponentsProvider.d.ts
export type CratisComponentsConfig = Partial<APIOptions>;   // primereact/api
export declare const cratisDefaults: CratisComponentsConfig;
export declare const mergeCratisComponentsConfig: (value: CratisComponentsConfig | undefined) => CratisComponentsConfig;
export declare const CratisComponentsProvider: ({ value, children }: CratisComponentsProviderProps) => React.JSX.Element;
```

---

## Notable observations

1. **No `useViewModel`** in `arc.react.mvvm` — only `withViewModel(viewModelType, targetComponent)`, where the component receives `{ viewModel, props }`.
2. **Observable query hooks return no `perform` function** — `useObservableQuery` returns `[QueryResultWithState<T>, SetSorting]`; only the non-observable `useQuery`/`useSuspenseQuery` families include `PerformQuery<TArguments>`.
3. **Paging hooks take a `Paging` instance, the `*When` classes take a `pageSize: number`.** `useQueryWithPaging(query, paging: Paging, args?, sorting?, isEnabled?)` vs `QueryWhen.useWithPaging(pageSize: number, args?, sorting?)`.
4. **`ValidationResultReason` is a const-object + string alias**, not an enum — comparisons must use `ValidationResultReason.Rule` etc.
5. **`ObservableQueryWhen` is a class you instantiate** (`new ObservableQueryWhen(QueryType, isEnabled)`), not a hook.
6. **`arc.react.mvvm` deep-imports `@cratis/arc.react/dialogs/DialogButtons`**, which is outside `arc.react`'s declared `exports` map — breaks under `node16`/`nodenext`/`bundler` resolution.
7. **`@cratis/components@2.5.2` peer-requires `@cratis/arc(.react) ^20.3.1`** while `21.0.0` is installed — an unsatisfied peer range worth being aware of when upgrading.
8. `UrlHelpers`, `ValidateRequestArguments`, `PhoneRule`, `UrlRule`, and `duplicateInstanceGuard` exist on disk but are not re-exported from their package/barrel `index.d.ts`, so they are only reachable via deep paths (which the `exports` maps block).
