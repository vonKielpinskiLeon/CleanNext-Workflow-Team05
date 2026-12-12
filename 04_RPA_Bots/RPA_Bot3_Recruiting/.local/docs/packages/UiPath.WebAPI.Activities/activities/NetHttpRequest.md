# HTTP Request

`UiPath.Web.Activities.Http.NetHttpRequest`

Configures and sends an HTTP request with customizable options for headers, authentication, cookies, retries, SSL, and request body formats. Supports Basic, OAuth bearer token, Windows/negotiated, AWS SigV4, and Integration Service **connector** authentication. Includes flexible retry mechanisms and graceful handling of errors, with optional continuation on failure.

> This activity has extensive runtime logic. For full understanding of defaults, side-effects, retry mechanics, and edge cases, read the [Observable Behavior](#nethttprequest--observable-behavior) section at the bottom of this document.

**Package:** `UiPath.WebAPI.Activities`
**Category:** Web
**Platform:** Cross-platform

> **XAML references.** This activity's class is `UiPath.Web.Activities.Http.NetHttpRequest`. Its assembly **and** namespace root are `UiPath.Web.Activities` (the `Web.Activities` form, without "API"). The `UiPath.WebAPI.Activities` package name belongs only in `project.json` — never in `assembly=`/`clr-namespace:`. In XAML, declare:
> ```xml
> xmlns:uwah="clr-namespace:UiPath.Web.Activities.Http;assembly=UiPath.Web.Activities"
> ```
> and reference the activity as `<uwah:NetHttpRequest .../>`. See [overview.md](../overview.md#identity--references-read-this-first) for the full prefix table.

## When to use

Use for HTTP calls that require retries, authentication, file downloads, or rich response inspection. For calls against an Integration Service connection, use `Connector` authentication so the base URL, auth headers, and API-key query parameters are injected automatically from the connector.

## Properties

### Input

| Name | Display Name | Kind | Type | Required | Default | Placeholder | Description |
|------|-------------|------|------|----------|---------|-------------|-------------|
| `RequestUrl` | Request URL | InArgument | `string` | Yes* | | The URL to send the HTTP request to. *When `AuthenticationType = Connector`, this acts as the **operation path** appended to the connector base URL and is optional (see [URL Handling](#url-handling)). |
| `Method` | Request method | Property | `HttpMethod` | No | `GET` | | The HTTP method to use. |
| `RequestBodyType` | Request body type | Property | `HttpRequestBodyType` | No | `None` | | The type of request body to send. |

### Authentication (conditional)

Properties in this group appear based on the value of `AuthenticationType`.

| Name | Display Name | Kind | Type | Visible When | Default | Description |
|------|-------------|------|------|------------|---------|-------------|
| `AuthenticationType` | Authentication | Property | `AuthenticationType` | Always | `None` | The authentication method to use. |
| `BasicAuthUsername` | Username | InArgument | `string` | `AuthenticationType = BasicUsernamePassword` | | The username for basic authentication. |
| `BasicAuthPassword` | Password | InArgument | `string` | `AuthenticationType = BasicUsernamePassword` AND not using secure password | | The password for basic authentication. |
| `BasicAuthSecurePassword` | Secure password | InArgument | `SecureString` | `AuthenticationType = BasicUsernamePassword` AND using secure password | | The password for basic authentication, stored as a secure string. |
| `OAuthToken` | Bearer token | InArgument | `string` | `AuthenticationType = OAuthToken` | | The OAuth2 bearer token. |
| `AwsAccessKeyId` | AWS access key ID | InArgument | `string` | `AuthenticationType = AwsSigV4` | | The AWS access key ID for SigV4 signing. |
| `AwsSecretAccessKey` | AWS secret access key | InArgument | `string` | `AuthenticationType = AwsSigV4` AND not using secure secret | | The AWS secret access key for SigV4 signing, stored as a plain string. Must be kept secure. |
| `AwsSecretAccessKeySecureString` | AWS secret access key (secure) | InArgument | `SecureString` | `AuthenticationType = AwsSigV4` AND using secure secret | | The AWS secret access key for SigV4 signing, stored as a secure string. This is the default mode; use the property's context menu to switch between the plain-string and secure-string fields. |
| `AwsRegion` | AWS region | InArgument | `string` | `AuthenticationType = AwsSigV4` | | The AWS region (e.g., us-east-1, eu-west-1) for SigV4 signing. |
| `AwsService` | AWS service name | InArgument | `string` | `AuthenticationType = AwsSigV4` | | The AWS service name (e.g., s3, dynamodb, lambda) for SigV4 signing. |
| `ConnectionId` | Connection | InArgument | `string` | `AuthenticationType = Connector` | | The Integration Service connection to authenticate with. The connector's base URL, auth headers, and query parameters are resolved from this connection at runtime. |
| `ConnectorKey` | Connector | InArgument | `string` | `AuthenticationType = Connector` | | The key of the selected connector. Used only to retrieve connector metadata when the activity is deserialized; it is not used in request logic. |
| `UseOsNegotiatedAuthCredentials` | Use operating system credentials | InArgument | `bool` | `AuthenticationType = NegotiatedAuthentication` | `True` | Whether to use operating system credentials for negotiated authentication. |
| `CustomNegotiatedAuthCredentials` | Custom credentials | InArgument | `NetworkCredential` | `AuthenticationType = NegotiatedAuthentication` AND not using OS credentials | | Custom network credentials for negotiated authentication. |

### Request Body (conditional)

Properties in this group appear based on the value of `RequestBodyType`.

| Name | Display Name | Kind | Type | Visible When | Default | Description |
|------|-------------|------|------|------------|---------|-------------|
| `TextPayload` | JSON payload | InArgument | `string` | `RequestBodyType = Text` | | The text or JSON body content. |
| `TextPayloadContentType` | Text content type | InArgument | `string` | `RequestBodyType = Text` | `"application/json"` | The content type header for text payloads. |
| `TextPayloadEncoding` | Text encoding | InArgument | `string` | `RequestBodyType = Text` | `"UTF-8"` | The encoding for text payloads. |
| `BinaryPayload` | Binary payload | InArgument | `byte[]` | `RequestBodyType = Binary` | | The binary content to send. |
| `FilePath` | Local file | InArgument | `string` | `RequestBodyType = Stream` AND using local file | | Path to a local file to stream as the request body. |
| `PathResource` | Resource file | InArgument | `IResource` | `RequestBodyType = Stream` AND not using local file | | Resource file to stream as the request body. |
| `FormData` | Url-encoded form data | InArgument | `Dictionary<string, string>` | `RequestBodyType = FormUrlEncoded` | | Form URL-encoded key-value data. |
| `FormDataParts` | Form data parts | InArgument | `IEnumerable<FormDataPart>` | `RequestBodyType = MultipartFormData` | | Multipart form data parts. |
| `LocalFiles` | Local files | InArgument | `IEnumerable<string>` | `RequestBodyType = MultipartFormData` | | Local file paths for multipart upload. |
| `ResourceFiles` | Resource files | InArgument | `IEnumerable<IResource>` | `RequestBodyType = MultipartFormData` | | Resource files for multipart upload. |

> **`FormDataPart` types — read if you hit `BC30002: type FormDataPart is not defined`.** `FormDataParts` holds items of `FormDataPart` and its subtypes `TextFormDataPart`, `FileFormDataPart`, and `BinaryFormDataPart`, all in `UiPath.Web.Activities.Http.Models` (assembly `UiPath.Web.Activities`) — **not** the activity's own namespace. In coded workflows add `using UiPath.Web.Activities.Http.Models;`; in XAML use the `uwahm:` prefix (see [overview.md](../overview.md#model--result-types-variable-types-multipart-parts)).

### Retry Policy (conditional)

Properties in this group appear based on the value of `RetryPolicyType`.

| Name | Display Name | Kind | Type | Visible When | Default | Description |
|------|-------------|------|------|------------|---------|-------------|
| `RetryPolicyType` | Retry policy type | Property | `RetryPolicyType` | Always | `Basic` | The retry strategy to use. |
| `RetryCount` | Retry count | InArgument | `int` | `RetryPolicyType = Basic` or `ExponentialBackoff` | `3` | Number of retry attempts. |
| `InitialDelay` | Initial delay | InArgument | `int` | `RetryPolicyType = Basic` or `ExponentialBackoff` | `500` | Initial delay in milliseconds before the first retry. |
| `PreferRetryAfterValue` | Use Retry-After header | InArgument | `bool` | `RetryPolicyType = Basic` or `ExponentialBackoff` | `True` | Whether to respect the server's Retry-After header value. |
| `MaxRetryAfterDelay` | Delay limit | InArgument | `int` | `RetryPolicyType = Basic` or `ExponentialBackoff` | `30000` | Maximum delay in milliseconds when using the Retry-After header. |
| `RetryStatusCodes` | Retry status codes | InArgument | `IEnumerable<HttpStatusCode>` | `RetryPolicyType = Basic` or `ExponentialBackoff` | | HTTP status codes that should trigger a retry. Not set: 408, 429, 500, 502, 503, 504. Empty list: no retry on status codes. |
| `Multiplier` | Multiplier | InArgument | `double` | `RetryPolicyType = ExponentialBackoff` | `2` | Exponential backoff multiplier applied to the delay between retries. |
| `UseJitter` | Use jitter | InArgument | `bool` | `RetryPolicyType = ExponentialBackoff` | `True` | Whether to add randomization to the delay between retries. |

### Request Options

| Name | Display Name | Kind | Type | Default | Placeholder | Description |
|------|-------------|------|------|---------|-------------|-------------|
| `FollowRedirects` | Follow redirects | InArgument | `bool` | `True` | | Whether to automatically follow HTTP redirects. |
| `MaxRedirects` | Max redirects | InArgument | `int` | `3` | | Maximum number of redirects to follow. Only visible when `FollowRedirects` is `True`. |
| `TimeoutInMiliseconds` | Request timeout | InArgument | `int?` | `10000` | | Request timeout in milliseconds. |
| `Headers` | Headers | InArgument | `Dictionary<string, string>` | | Click to open | Custom HTTP headers to include in the request. Names and values cannot contain a carriage return, a line feed or a null character; such an entry is rejected before the request is sent (see [Line breaks in headers and cookies](#line-breaks-in-headers-and-cookies)). |
| `Parameters` | Parameters | InArgument | `Dictionary<string, string>` | | Click to open | URL query parameters to append to the request URL. |
| `Cookies` | Additional cookies | InArgument | `Dictionary<string, string>` | | | Extra cookies to send with the request. Names and values cannot contain a carriage return, a line feed or a null character (see [Line breaks in headers and cookies](#line-breaks-in-headers-and-cookies)). |

### Client Options

| Name | Display Name | Kind | Type | Default | Description |
|------|-------------|------|------|---------|-------------|
| `DisableSslVerification` | Disable SSL verification | InArgument | `bool` | `False` | Whether to skip SSL certificate validation. |
| `TlsProtocol` | TLS protocol | InArgument | `SupportedTlsProtocols` | `Automatic` | The TLS protocol version to use. |
| `EnableCookies` | Enable cookies | InArgument | `bool` | `True` | Whether to enable cookie handling. |
| `ClientCertPath` | Client certificate | InArgument | `string` | | Path to a client certificate file (.pfx or .p12), or the subject name of a certificate in the current user's certificate stores: Personal (`CurrentUser\My`) is searched first, then Trusted Root (`CurrentUser\Root`). For a subject name, the first match is used and the password is ignored. |
| `ClientCertPassword` | Client certificate password | InArgument | `string` | | Plain-string password for the client certificate (available via menu action). |
| `ClientCertSecurePassword` | Client certificate secure password | InArgument | `SecureString` | | Secure password for the client certificate. |
| `ProxySetting` | Proxy settings | Property | `ProxySettingType` | `None` | Proxy usage configuration. |
| `ProxyConfiguration` | Proxy configuration | InArgument | `WebProxyConfiguration` | | Custom proxy configuration. Only visible when `ProxySetting = Custom`. |

### Connectivity

| Name | Display Name | Kind | Type | Default | Description |
|------|-------------|------|------|---------|-------------|
| `ConnectivityType` | Connectivity | Property | `ConnectivityType` | `Direct` | How the request reaches its target. `PrivateRelay` routes the request through the UiPath Relay gateway to reach an endpoint inside a private network. |

Relay is transport, and it authorizes itself on its own header — endpoint authentication is a separate concern and the two compose. The URL stays the URL of the real endpoint; only the route changes. See [Private (Relay) Connectivity](#private-relay-connectivity) for the runtime behavior.

When `Private (Relay)` is selected, the designer shows a read-only information box under this property carrying the identity, address-resolution, and option-scope notes. It is design-time guidance only: there is no relay address to enter, and nothing extra is serialized into the workflow.

**Not supported with `PrivateRelay`.** These combinations are rejected before any network call:

| Setting | Why it is rejected |
|---------|--------------------|
| `AuthenticationType = Connector` | The connection supplies its own base URL, and Integration Service handles relaying itself. |
| `AuthenticationType = NegotiatedAuthentication` | It authenticates the connection rather than the request, and the robot's connection ends at UiPath, so it cannot reach the on-premises endpoint. Use an authentication type that sends credentials in a header. |
| `DisableSslVerification = True` | It applies to the connection to UiPath. The Relay client makes the connection to the endpoint from inside your network, using the certificate store of the machine it runs on. |
| `ClientCertPath` set | Same scope: the certificate would be presented to UiPath, not to the on-premises endpoint. |
| `RequestUrl` without `http://` or `https://` | The scheme is part of the endpoint registered in the Relay group, so it is not assumed; a Direct request would get `http://` prepended. |

All five are workflow validation errors: the activity is flagged in the designer and in the Error List, and the workflow cannot run until the combination is resolved. The two transport options and the URL are flagged only when the designer can resolve their value; an expression is checked at run time instead.

### Response Options

| Name | Display Name | Kind | Type | Default | Placeholder | Description |
|------|-------------|------|------|---------|-------------|-------------|
| `SaveResponseAsFile` | Always save response as file | InArgument | `bool` | `False` | | Whether to save the response body to a file. |
| `OutputFileTargetFolder` | Output file target folder | InArgument | `string` | | Current project folder | Target folder path for the saved response file. |
| `OutputFileName` | Output file name | InArgument | `string` | | Content-Disposition file name | Custom filename for the saved response file. |
| `FileOverwrite` | If the file already exists | Property | `FileOverwriteOption` | `AutoRename` | | Behavior when the output file already exists. |
| `SaveRawRequestResponse` | Enable debugging info | InArgument | `bool` | `False` | | Whether to save raw request and response data for debugging. Credential-bearing headers and URL query parameters are redacted in the output (see [Debug Output](#debug-output)). |

### Output

| Name | Display Name | Kind | Type | Description |
|------|-------------|------|------|-------------|
| `Result` | Result | OutArgument | `HttpResponseSummary` | The full HTTP response summary. |

**`HttpResponseSummary` properties:**

| Property | Type | Description |
|----------|------|-------------|
| `StatusCode` | `HttpStatusCode` | The HTTP status code of the response. |
| `TextContent` | `string` | The response body as text. |
| `BinaryContent` | `byte[]` | The response body as a byte array. |
| `File` | `ILocalResource` | The downloaded file resource, if the response was saved to a file. |
| `Headers` | `IEnumerable<KeyValuePair<string, string>>` | The response headers. |
| `ContentHeaders` | `IEnumerable<KeyValuePair<string, string>>` | Content-specific response headers. |
| `RawRequestDebuggingInfo` | `string` | Raw request debug information, available when `SaveRawRequestResponse` is enabled. Sensitive values (auth headers, cookies, API keys, presigned-URL query parameters) are redacted — see [Debug Output](#debug-output). |

> **Type location — read if you hit "unknown type `HttpResponseSummary`".** `HttpResponseSummary` is **not** in the same namespace as this activity. It lives in `UiPath.Web.Activities.Http.Models`, assembly `UiPath.Web.Activities`. In XAML, a variable of this type needs `xmlns:uwahm="clr-namespace:UiPath.Web.Activities.Http.Models;assembly=UiPath.Web.Activities"` and is referenced as `x:TypeArguments="uwahm:HttpResponseSummary"`. In coded workflows, add `using UiPath.Web.Activities.Http.Models;`. The same namespace holds the activity's enums and the `FormDataPart` types (see [Request Body](#request-body-conditional)).

### Common

| Name | Display Name | Kind | Type | Default | Description |
|------|-------------|------|------|---------|-------------|
| `ContinueOnError` | Continue on error | InArgument | `bool` | `True` | Whether to continue workflow execution when the request fails because of a network error. A timeout is not covered: the activity throws `TimeoutException`. |

## Valid Configurations

The activity uses conditional property groups where certain properties only appear based on the value of a controlling property.

### Request Body modes (`RequestBodyType`)

- **None** -- No request body is sent.
- **Text** -- Shows `TextPayload`, `TextPayloadContentType`, and `TextPayloadEncoding`.
- **FormUrlEncoded** -- Shows `FormData` for URL-encoded key-value pairs.
- **MultipartFormData** -- Shows `FormDataParts`, `LocalFiles`, and `ResourceFiles` for multipart uploads.
- **Binary** -- Shows `BinaryPayload` for raw binary content.
- **Stream** -- Shows either `FilePath` (local file) or `PathResource` (resource file) to stream.

### Authentication modes (`AuthenticationType`)

- **None** -- No authentication is applied.
- **BasicUsernamePassword** -- Shows `BasicAuthUsername` and either `BasicAuthPassword` or `BasicAuthSecurePassword`.
- **Client certificate password mode** -- For certificate auth, the password can be entered as either `ClientCertPassword` or `ClientCertSecurePassword` (menu toggle in the designer).
- **OAuthToken** -- Shows `OAuthToken` for a bearer token.
- **NegotiatedAuthentication** -- Shows `UseOsNegotiatedAuthCredentials` and optionally `CustomNegotiatedAuthCredentials`.
- **AwsSigV4** -- Shows `AwsAccessKeyId`, `AwsSecretAccessKey`, `AwsRegion`, and `AwsService` for AWS Signature Version 4 signing.
- **Connector** -- Shows `ConnectionId` (and stores `ConnectorKey`). The base URL, auth headers, and query parameters come from the selected Integration Service connection; `RequestUrl` becomes the operation path.

### Retry Policy modes (`RetryPolicyType`)

- **None** -- No retries are performed.
- **Basic** -- Shows `RetryCount`, `InitialDelay`, `PreferRetryAfterValue`, `MaxRetryAfterDelay`, and `RetryStatusCodes`.
- **ExponentialBackoff** -- Shows the same properties as Basic plus `Multiplier` and `UseJitter`.

### Proxy modes (`ProxySetting`)

- **None** -- No proxy is used.
- **SystemDefault** -- Uses the system default proxy.
- **Custom** -- Shows `ProxyConfiguration` for a custom proxy setup.

### Connectivity modes (`ConnectivityType`)

- **Direct** -- The request is sent straight to the target host.
- **PrivateRelay** -- Routes the request through the UiPath Relay gateway; shows the read-only relay information box, and rejects `Connector` and `NegotiatedAuthentication` authentication, the `DisableSslVerification` and `ClientCertPath` transport options, and a `RequestUrl` without `http://` or `https://` (see [Validation (Pre-Flight)](#validation-pre-flight)).

### Redirect handling

- When `FollowRedirects` is `True`, the `MaxRedirects` property becomes visible.
- When `ConnectivityType = PrivateRelay`, `FollowRedirects` and `MaxRedirects` still apply, but only same-origin redirects are followed — see [Redirects](#redirects).

## Enum Reference

| Enum | Values |
|------|--------|
| `HttpMethod` | `GET`, `POST`, `PUT`, `DELETE`, `HEAD`, `OPTIONS`, `PATCH`, `TRACE` |
| `HttpRequestBodyType` | `None`, `Text`, `FormUrlEncoded`, `MultipartFormData`, `Binary`, `Stream` |
| `AuthenticationType` | `None`, `BasicUsernamePassword`, `OAuthToken`, `NegotiatedAuthentication`, `Connector`, `AwsSigV4` |
| `RetryPolicyType` | `None`, `Basic`, `ExponentialBackoff` |
| `FileOverwriteOption` | `AutoRename`, `Replace`, `Discard` |
| `ProxySettingType` | `None`, `SystemDefault`, `Custom` |
| `SupportedTlsProtocols` | `Automatic`, `Tls12`, `Tls13` |
| `ConnectivityType` | `Direct`, `PrivateRelay` |

## XAML Examples

> The snippets below use the prefix `uwah:` for `clr-namespace:UiPath.Web.Activities.Http;assembly=UiPath.Web.Activities`. The first example shows the full `<Activity>` wrapper with every `xmlns` it needs; later snippets show only the activity element.
>
> **These examples use VB-expression syntax** (the `[ … ]` bracket shorthand). In a **C# expression project** (root has `ExpressionActivityEditor="C#"`) the bracket form fails validation — bind values with `CSharpValue`/`CSharpReference` child elements instead. See [Expression language: VB vs C#](../overview.md#expression-language-xaml-vb-vs-c) for both forms; a C# version of the example below follows it.
>
> **Escape `&` as `&amp;` inside attribute values.** A literal `&` in a `RequestUrl`, header, or expression (e.g. a URL with multiple query parameters `a=1&b=2`) makes the XAML parser fail with `An error occurred while parsing EntityName`. Write the URL as `…?a=1&amp;b=2`.

### Complete workflow — GET then Deserialize JSON (VB expression)

A full, loadable `Main.xaml` that calls an API and parses the response. Note the `uwah:` (NetHttpRequest), `web:` (Deserialize JSON), and `jn:` (`JObject` type argument) namespaces. This is the **VB-expression** form (bracket shorthand).

```xml
<Activity mc:Ignorable="sap sap2010" x:Class="Main"
    xmlns="http://schemas.microsoft.com/netfx/2009/xaml/activities"
    xmlns:mc="http://schemas.openxmlformats.org/markup-compatibility/2006"
    xmlns:sap2010="http://schemas.microsoft.com/netfx/2010/xaml/activities/presentation"
    xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
    xmlns:uwah="clr-namespace:UiPath.Web.Activities.Http;assembly=UiPath.Web.Activities"
    xmlns:uwahm="clr-namespace:UiPath.Web.Activities.Http.Models;assembly=UiPath.Web.Activities"
    xmlns:web="clr-namespace:UiPath.Web.Activities;assembly=UiPath.Web.Activities"
    xmlns:jn="clr-namespace:Newtonsoft.Json.Linq;assembly=Newtonsoft.Json">
  <Sequence DisplayName="Main">
    <Sequence.Variables>
      <Variable x:TypeArguments="uwahm:HttpResponseSummary" Name="httpResponse" />
      <Variable x:TypeArguments="jn:JObject" Name="jsonResult" />
    </Sequence.Variables>
    <uwah:NetHttpRequest DisplayName="GET API Data"
      RequestUrl="[&quot;https://jsonplaceholder.typicode.com/todos/1&quot;]"
      Method="GET"
      Result="[httpResponse]" />
    <web:DeserializeJson x:TypeArguments="jn:JObject"
      DisplayName="Deserialize JSON"
      JsonString="[httpResponse.TextContent]"
      JsonObject="[jsonResult]" />
  </Sequence>
</Activity>
```

### Same workflow — C# expression project

In a C# project, set `ExpressionActivityEditor="C#"` on the root and bind non-literal values with `CSharpValue` (in-arguments) and `CSharpReference` (out-arguments) child elements. The `xmlns` declarations are identical; literal scalars like `Method` stay plain attributes.

```xml
<Activity mc:Ignorable="sap sap2010" x:Class="Main"
    sap2010:ExpressionActivityEditor.ExpressionActivityEditor="C#"
    xmlns="http://schemas.microsoft.com/netfx/2009/xaml/activities"
    xmlns:mc="http://schemas.openxmlformats.org/markup-compatibility/2006"
    xmlns:sap2010="http://schemas.microsoft.com/netfx/2010/xaml/activities/presentation"
    xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
    xmlns:uwah="clr-namespace:UiPath.Web.Activities.Http;assembly=UiPath.Web.Activities"
    xmlns:uwahm="clr-namespace:UiPath.Web.Activities.Http.Models;assembly=UiPath.Web.Activities"
    xmlns:web="clr-namespace:UiPath.Web.Activities;assembly=UiPath.Web.Activities"
    xmlns:jn="clr-namespace:Newtonsoft.Json.Linq;assembly=Newtonsoft.Json">
  <Sequence DisplayName="Main">
    <Sequence.Variables>
      <Variable x:TypeArguments="uwahm:HttpResponseSummary" Name="httpResponse" />
      <Variable x:TypeArguments="jn:JObject" Name="jsonResult" />
    </Sequence.Variables>
    <uwah:NetHttpRequest DisplayName="GET API Data" Method="GET">
      <uwah:NetHttpRequest.RequestUrl>
        <InArgument x:TypeArguments="x:String">
          <CSharpValue x:TypeArguments="x:String">"https://jsonplaceholder.typicode.com/todos/1"</CSharpValue>
        </InArgument>
      </uwah:NetHttpRequest.RequestUrl>
      <uwah:NetHttpRequest.Result>
        <OutArgument x:TypeArguments="uwahm:HttpResponseSummary">
          <CSharpReference x:TypeArguments="uwahm:HttpResponseSummary">httpResponse</CSharpReference>
        </OutArgument>
      </uwah:NetHttpRequest.Result>
    </uwah:NetHttpRequest>
    <web:DeserializeJson x:TypeArguments="jn:JObject" DisplayName="Deserialize JSON">
      <web:DeserializeJson.JsonString>
        <InArgument x:TypeArguments="x:String">
          <CSharpValue x:TypeArguments="x:String">httpResponse.TextContent</CSharpValue>
        </InArgument>
      </web:DeserializeJson.JsonString>
      <web:DeserializeJson.JsonObject>
        <OutArgument x:TypeArguments="jn:JObject">
          <CSharpReference x:TypeArguments="jn:JObject">jsonResult</CSharpReference>
        </OutArgument>
      </web:DeserializeJson.JsonObject>
    </web:DeserializeJson>
  </Sequence>
</Activity>
```

> `CSharpValue` and `CSharpReference` resolve through the default activities namespace, so no extra `xmlns` is required — the sample above is the form Studio emits for C# projects and loads as-is (verified against validated C#-expression workflows). A fully-qualified `mca:CSharpValue` (where `mca` is `clr-namespace:Microsoft.CSharp.Activities;assembly=System.Activities`) is equivalent; the `assembly=` token is `System.Activities`, not the `UiPath.Workflow` DLL name.

### GET request with basic authentication and retry

```xml
<uwah:NetHttpRequest
  DisplayName="GET API Data"
  RequestUrl="[&quot;https://api.example.com/data&quot;]"
  Method="GET"
  RequestBodyType="None"
  AuthenticationType="BasicUsernamePassword"
  BasicAuthUsername="[apiUser]"
  BasicAuthPassword="[apiPassword]"
  RetryPolicyType="Basic"
  RetryCount="[3]"
  TimeoutInMiliseconds="[10000]"
  Result="[httpResponse]" />
```

### POST request with JSON body and OAuth token

When sending a JSON body, set `RequestBodyType="Text"` **and** `TextPayloadContentType="application/json"` explicitly. Although `application/json` is the default, setting it makes the request self-documenting and guarantees the correct `Content-Type` header.

```xml
<uwah:NetHttpRequest
  DisplayName="POST JSON Data"
  RequestUrl="[&quot;https://api.example.com/items&quot;]"
  Method="POST"
  RequestBodyType="Text"
  TextPayload="[jsonPayload]"
  TextPayloadContentType="[&quot;application/json&quot;]"
  AuthenticationType="OAuthToken"
  OAuthToken="[bearerToken]"
  Result="[httpResponse]" />
```

### GET request using an Integration Service connector

With connector authentication, `RequestUrl` is the operation path appended to the connector base URL; auth headers and query parameters come from the connection.

```xml
<uwah:NetHttpRequest
  DisplayName="GET via Connector"
  RequestUrl="[&quot;/customers&quot;]"
  Method="GET"
  RequestBodyType="None"
  AuthenticationType="Connector"
  ConnectionId="[connectionId]"
  ConnectorKey="[&quot;uipath-myconnector&quot;]"
  Result="[httpResponse]" />
```

### POST request signed with AWS SigV4

```xml
<uwah:NetHttpRequest
  DisplayName="POST to S3"
  RequestUrl="[&quot;https://s3.eu-west-1.amazonaws.com/my-bucket/key&quot;]"
  Method="PUT"
  RequestBodyType="Binary"
  BinaryPayload="[payloadBytes]"
  AuthenticationType="AwsSigV4"
  AwsAccessKeyId="[awsAccessKeyId]"
  AwsSecretAccessKey="[awsSecretAccessKey]"
  AwsRegion="[&quot;eu-west-1&quot;]"
  AwsService="[&quot;s3&quot;]"
  Result="[httpResponse]" />
```

### GET request through a private relay

The target host is resolved by the Relay client inside the private network; the robot never dials it directly. Endpoint authentication is unaffected — the bearer token below is forwarded to the endpoint unchanged.

```xml
<uwah:NetHttpRequest
  DisplayName="GET Intranet Orders"
  RequestUrl="[&quot;https://intranet.corp.local/api/orders&quot;]"
  Method="GET"
  RequestBodyType="None"
  ConnectivityType="PrivateRelay"
  AuthenticationType="OAuthToken"
  OAuthToken="[bearerToken]"
  Result="[httpResponse]" />
```

## Notes

- Cookies can persist across activity calls within the same workflow execution.
- Only one of `TextContent`, `BinaryContent`, or `File` is meaningfully populated per response.
- With `Connector` authentication, `RequestUrl` is the operation path relative to the connector base URL; leave it empty to call the base URL itself.

## Use with other activities

### Preparing inputs

- Use **Serialize JSON** to convert a .NET object to a JSON string before assigning it to `TextPayload` (when `RequestBodyType = Text`).
- Use **Serialize JSON** with custom `JsonSerializationSettings` for non-default serialization (date format, null handling, etc.) before sending.

### Processing outputs

- Use `StatusCode` to guard downstream parsing (for example, only deserialize on success codes you expect).
- When `TextContent` contains JSON, use **Deserialize JSON** or **Deserialize JSON Array** to parse it before further processing.
- When `TextContent` contains XML, use **Deserialize XML** followed by **Execute XPath**, **Get XML Nodes**, or **Get XML Node Attributes**.
- When `File` is populated, treat it as the response payload for downstream file-based activities instead of using `TextContent` or `BinaryContent`.
- Use `Headers` and `ContentHeaders` to capture server metadata needed for follow-up requests.

---

# NetHttpRequest — Observable Behavior

This section describes **what it does**. Focus: side-effects, shared state, defaults, edge cases, and the output contract.

## Runtime execution flow (high level)

At runtime, request processing follows this sequence:

1. Validate input values (including endpoint constraints).
2. Preprocess connector input (only when `AuthenticationType = Connector`): resolve the connection, prepend the connector base URL to the operation path, and merge connector headers and query parameters. The merged headers are then checked for line breaks (see [Line breaks in headers and cookies](#line-breaks-in-headers-and-cookies)).
3. Normalize URL (adds `http://` when scheme is missing).
4. Append query parameters to the URL.
5. Create `HttpClient` using transport config, late-bound config, and timeout.
6. Create `HttpRequestMessage` with method + final URL.
7. Apply activity metadata.
8. Apply cookies through the shared cookie manager.
9. Resolve text encoding.
10. Build request body from the selected body type.
11. Add request headers (applied after body build, so explicit headers can override defaults such as `Content-Type`).
12. Send request with `ResponseHeadersRead` and cancellation token.
13. Build `HttpResponseSummary` using response options.

Important implications:
- Connector preprocessing runs before URL normalization, so the resolved absolute URL is what gets validated and sent.
- URL normalization and parameter appending happen before length validation and send.
- Header application happens after body construction.
- Cancellation token is propagated through body preparation, send, and response processing.

## Defaults

See [Parameter Configuration Guide](#parameter-configuration-guide) for full details on how each property interacts with others and when to set it.

| Property | Default | Notes |
| --- | --- | --- |
| Method | `GET` | |
| EnableCookies | `true` | Cookies persist across calls (see below) |
| TimeoutInMiliseconds | 10 000 ms | |
| ContinueOnError | `true` | Network errors become 503 responses; timeouts still throw |
| FollowRedirects | `true` | |
| MaxRedirects | 3 | Only used when `FollowRedirects = true` |
| ConnectivityType | `Direct` | `PrivateRelay` routes through the UiPath Relay gateway; see [Private (Relay) Connectivity](#private-relay-connectivity) |
| RetryPolicyType | `Basic` | Constant-delay retries enabled by default |
| RetryCount | 3 | Retries after the first attempt, so up to 4 calls in all |
| InitialDelay | 500 ms | |
| Multiplier | 2.0 | Only used with `ExponentialBackoff` policy |
| UseJitter | `true` | Adds 0–99 ms random noise per retry |
| PreferRetryAfterValue | `true` | Honors server `Retry-After` header |
| MaxRetryAfterDelay | 30 000 ms | Cap on server-suggested delay |
| TextPayloadEncoding | UTF-8 | |
| TextPayloadContentType | application/json | |
| FileOverwrite | AutoRename | |
| SaveResponseAsFile | `false` | |
| SaveRawRequestResponse | `false` | |
| URL scheme when omitted | `http://` | **Not** https |

## Side-Effects and Shared State

### Cookie Persistence (Workflow-Scoped)

A **single cookie jar** is shared across every NetHttpRequest call in the same workflow execution.

Observable effects:
- Server-set cookies (`Set-Cookie` headers) from one call are automatically sent on subsequent calls to the same domain.
- User-supplied cookies (`Cookies` property) are added to the same jar and accumulate — they are **never cleared**. They are stored for the request's host and its subdomains. Two kinds are stored for that host only: an entry whose value holds several `;`-separated cookies, and any entry for a host whose name has non-ASCII characters.
- Even if a later call sets `EnableCookies = false`, the jar still holds cookies from earlier calls. The `false` flag only prevents the jar from being *read* for that specific request.

When this matters:
- Login flows: a first call authenticates, subsequent calls automatically carry the session cookie.
- Browser-like cookie reuse: cookies set for `api.example.com` are sent on future calls to the same host, even from different parts of the workflow.

### Connection Pooling (Automatic, Transparent)

Requests with **identical transport settings** (SSL config, proxy, cookies, redirects, client cert, negotiated auth) share the same connection pool.

Observable effects:
- Subsequent requests to the same host reuse TCP connections (faster).
- Idle connections close after ~30 seconds.
- Connections recycle after ~5 minutes (picks up DNS changes).
- Max 100 concurrent connections per server.

When this matters:
- High-throughput loops benefit automatically — no configuration needed.
- Changing any transport setting (e.g., toggling `DisableSslVerification`) creates a separate pool; connections are not shared across pools.

### File System Writes

When a response is saved to disk (either `SaveResponseAsFile = true` or the response is detected as a file-type like image/pdf/etc.):

- Files are written atomically: content streams to a temp file first, then moved to the final path. No partial files on failure.
- `FileOverwrite` modes:
  - **AutoRename** — appends ` 1`, ` 2`, etc. if the file already exists.
  - **Replace** — deletes existing file, then writes.
  - **Discard** — throws `IOException` immediately if file exists (before downloading the body).
- Default target folder: `Environment.CurrentDirectory` if none specified.
- Filename resolution order: user-supplied `OutputFileName` → server `Content-Disposition` header → auto-generated `downloaded_file_<GUID>`.

### Automatic Decompression

gzip, deflate, and brotli responses are **always** transparently decompressed. `TextContent` and `BinaryContent` contain the decompressed data. The `Content-Length` header in `ContentHeaders` may still reflect the compressed size.

## Retry Behavior

Retries are **enabled by default** (`Basic` policy, 3 retries after the first attempt, 500 ms delay).

### What triggers a retry

- **Network failure** (`HttpRequestException`) — connection refused, DNS failure, etc.
- **Retryable status code** — by default: `408`, `429`, `500`, `502`, `503`, `504`. Customizable via `RetryStatusCodes`:
  - **Not set** (the property is absent or evaluates to `null`): the default list applies.
  - **Empty list**: no status code triggers a retry. Studio writes an empty list when you clear the field.
  - **A list**: only the status codes in that list trigger a retry.
- Any other status code (e.g., `400`, `401`, `404`) does **not** trigger a retry — the response is returned immediately.

### Retry policies

| Policy | Delay pattern |
| --- | --- |
| `None` | No retries |
| `Basic` | Same delay every time (`InitialDelay`) |
| `ExponentialBackoff` | `delay = delay × Multiplier` each attempt, plus optional jitter (0–99 ms) |

### Retry-After header

When `PreferRetryAfterValue = true` (default) and the server sends a `Retry-After` header:
- The server's suggested delay is used instead of the policy delay.
- It is capped at `MaxRetryAfterDelay` (default 30 s).
- For `ExponentialBackoff`: the server delay replaces the *wait* but the internal multiplier still progresses — so the next fallback delay is still doubled from where it was, not reset.

### Exhausted retries

If all attempts fail:
- With `ContinueOnError = true` → a synthetic **503** response is returned.
- With `ContinueOnError = false` → the last `HttpRequestException` propagates.

## ContinueOnError Behavior

When `ContinueOnError = true` (the default):

| Error type | Caught? | Result |
| --- | --- | --- |
| Network failure (`HttpRequestException`) | Yes (on every attempt) | Each attempt is converted to a synthetic 503 response; the exception message is placed in `TextContent`. The retry handlers retry it as a network failure, whether or not `503` is in `RetryStatusCodes`. |
| Timeout before the response headers | **No** | `TimeoutException` propagates to the caller |
| Validation error (null URL, etc.) | **No** | Exception propagates to the caller |
| Response body read failure (truncated or reset body, invalid compressed data, failure to read the body from the network while the response is saved to a file) | Yes | A synthetic 503 response with the error message in `TextContent`. The 503 is not saved as a file and is **not retried**: it is produced after the retry handlers have finished. |
| Response body stall (no body bytes arrive for `TimeoutInMiliseconds`) | **No** | `TimeoutException` propagates to the caller |
| Failure to write the local response file (for example a full disk or a denied path) | **No** | Exception propagates to the caller |
| Cancellation by the caller | **No** | The cancellation propagates |

**Timeouts:** `ContinueOnError` does not cover a timeout, before or after the response headers. The activity throws `TimeoutException` with `ContinueOnError` on or off. To continue the workflow after a timeout, put the activity in a Try Catch that catches `TimeoutException`. A Retry Scope or a higher `TimeoutInMiliseconds` can make a timeout less likely, but neither handles it: when the last attempt times out, the exception still stops the workflow. A cancellation of the workflow is never turned into a response.

**Body timeout:** after the headers arrive, the timeout applies to each wait for body data, not to the whole body. Each completed read starts the window again, so a body that keeps arriving can take longer than `TimeoutInMiliseconds`. A server that sends its headers and then sends nothing for longer than the timeout makes the activity throw `TimeoutException`.

Interaction with retries:
- A network failure gets the same number of attempts whatever `ContinueOnError` is set to. It is retried even when `RetryStatusCodes` is empty or does not contain `503`. Use `RetryPolicyType = None` to switch retries off. All attempts and the delays between them count against `TimeoutInMiliseconds`. If the timeout runs out first, the activity throws `TimeoutException`, also with `ContinueOnError = true`.
- **With `ContinueOnError = true`**: `HttpRequestException` is caught by the `ContinueOnError` handler on **each** attempt and converted into a synthetic 503. The retry handlers recognise this 503 as a network failure and retry it. After all retries are exhausted, the final synthetic 503 response is returned to the workflow.
- **With `ContinueOnError = false`**: `HttpRequestException` is not converted to 503. It flows directly into the retry handlers, which retry it according to the retry policy. If all retries are exhausted, the last `HttpRequestException` is propagated to the workflow.
- A `503` sent by the server is not a network failure. It is retried only when `503` is in `RetryStatusCodes`.

A failure while the response body is read happens after the retry handlers have returned, so it is never retried, even when `503` is in `RetryStatusCodes`. With `ContinueOnError = true` the synthetic 503 is the final result. With `ContinueOnError = false` the read exception (`HttpRequestException`, `IOException` or `InvalidDataException`) propagates. A higher `RetryCount` does not recover a truncated download.

## Authentication

| `AuthenticationType` | What happens |
| --- | --- |
| `None` | No auth header set. |
| `BasicUsernamePassword` | `Authorization: Basic <base64(user:pass)>` added to every request. Use `BasicAuthUsername` with either `BasicAuthPassword` (string) or `BasicAuthSecurePassword` (secure string). Throws if username or password is empty. |
| `OAuthToken` | `Authorization: Bearer <token>` added. Throws if token is empty. |
| `NegotiatedAuthentication` | Windows/Kerberos negotiation at the connection level. Set `UseOsNegotiatedAuthCredentials = true` to use current Windows credentials. If `false`, provide `CustomNegotiatedAuthCredentials` (a `NetworkCredential` instance). The custom credentials answer only `Negotiate` and `NTLM` challenges. See [Negotiated authentication and other challenges](#negotiated-authentication-and-other-challenges). |
| `AwsSigV4` | The request is signed with AWS Signature Version 4 just before it is sent. The handler adds `X-Amz-Date`, `X-Amz-Content-SHA256`, and an `Authorization: AWS4-HMAC-SHA256 ...` header (plus `X-Amz-Security-Token` when temporary credentials are used). Requires `AwsAccessKeyId`, `AwsSecretAccessKey`, `AwsRegion`, and `AwsService`. |
| `Connector` | Authentication is delegated to an Integration Service connection identified by `ConnectionId`. The connector's base URL, auth headers, and any API-key query parameters are resolved and injected at runtime. See [Connector Authentication](#connector-authentication) for the full behavior. |

Auth headers are set **per request** — they are not cached or shared.

### Negotiated authentication and other challenges

With `NegotiatedAuthentication`, `CustomNegotiatedAuthCredentials` are used only for a `WWW-Authenticate: Negotiate` or `WWW-Authenticate: NTLM` challenge. Those schemes send a proof of the password, not the password.

- A server that offers only `Basic` or only `Digest` gets no credentials. The activity returns the server's `401` response.
- The same applies when a server first offers `Negotiate` or `NTLM` and then answers with a `Basic` or `Digest` challenge.
- To sign in to a server that uses Basic authentication, set `AuthenticationType = BasicUsernamePassword`. Use HTTPS, because Basic sends the password in a form that anyone on the network path can read.
- A workflow that used `NegotiatedAuthentication` with custom credentials against a Basic-only or Digest-only server gets `401` and must change the authentication type. The activity has no option for Digest authentication.
- `UseOsNegotiatedAuthCredentials = true` is not changed. The operating system identity has no user name or password that the activity can send. To a server that offers only `Basic`, the .NET 6 and .NET 8 runtimes answer with an empty user name and an empty password (`Authorization: Basic Og==`), and the .NET 10 runtime sends no answer. The identity object must stay as it is: .NET uses it to keep the connections of different Windows identities apart.

`NegotiatedAuthentication` and `Connector` cannot be combined with `ConnectivityType = PrivateRelay`, for different reasons: `NegotiatedAuthentication` authenticates the connection rather than the request, and that connection ends at UiPath; `Connector` supplies its own base URL and Integration Service relays on its own. See [Private (Relay) Connectivity](#private-relay-connectivity).

## URL Handling

- If the URL has no scheme (`example.com/api`), `http://` is prepended — **not** `https://`. Under `PrivateRelay` such a URL is rejected instead.
- Query parameters from the `Parameters` dictionary are URI-escaped and appended.
- Existing query strings in the URL are preserved; parameters are appended with `&`.
- Final URL must be ≤ 2000 characters.

### Connector authentication URL composition

When `AuthenticationType = Connector`, `RequestUrl` is treated as the **operation path** appended to the connector's base URL rather than a standalone URL:

- Empty path -> the connector base URL is used as-is.
- Path starting with `/` or `?` -> concatenated directly to the base URL (no extra slash).
- Any other path -> joined to the base URL with a single `/`.
- A user-supplied **absolute** URL does **not** override the connector base URL; the base URL is always prepended. This is a deliberate fail-closed measure so connector-injected credentials (auth headers, API-key query parameters) cannot be sent to an arbitrary host.
- If the connector base URL cannot be resolved, or the composed URL is not a valid absolute `http`/`https` URL, the activity throws instead of sending the request.

## Connector Authentication

When `AuthenticationType = Connector`, the activity resolves an Integration Service connection (`ConnectionId`) and augments the request from the connector's configuration. The connector's authentication style is detected automatically and mapped to a request header or query parameter:

| Connector auth style | What is injected |
| --- | --- |
| Custom API key | The configured key/value pair, added either as a header or as a query parameter depending on the connector's "add to" setting (header is the default). |
| Personal access token | `Authorization: <prefix> <token>` (prefix defaults to `Bearer`). |
| OAuth 2.0 / OAuth / OAuth user token | `Authorization: <tokenType> <token>` (token type defaults to `Bearer`). |
| Basic | `Authorization: Basic <base64(user:pass)>`. |
| OAuth basic header | `Authorization: Basic <base64(apiKey:apiSecret)>` when the connector enables the basic-header option. |

Additional behaviors:

- **Header resolution from configuration** — connector configuration entries that name a header (e.g. `header.X-Custom`) are also merged into the request.
- **Access-token fallback** — for token-based connector auth where no `Authorization` header was produced directly, the activity requests an access token from Integration Service and applies it as `Authorization: <tokenType> <token>`.
- **Explicit override** — if the connector configuration carries an explicit `Authorization` / `AuthHeader` value, it takes precedence over the inferred header.
- **Precedence** — connector-supplied headers and query parameters **override** values already present on the request with the same key. User-supplied headers that the connector does not set are preserved.
- **401 refresh-and-retry** — if a connector-authenticated request returns `401 Unauthorized`, the activity asks Integration Service for a fresh token and replays the request **once** with the new `Authorization` header. If the refresh yields no token, throws, or the retry still returns `401`, the original `401` response is returned. The request is replayed as-is, so a forward-only `Stream` body replays empty on the second attempt (same limitation as the retry handlers).
- **Availability** — connector authentication requires the Integration Service access provider to be present in the runtime. When it is unavailable, the activity throws rather than sending an unauthenticated request.

## Request Body

| `RequestBodyType` | What's sent | Content-Type set to |
| --- | --- | --- |
| `None` | No body | — |
| `Text` | `StringContent` with the specified encoding | `TextPayloadContentType` (default `application/json`) |
| `FormUrlEncoded` | Key-value pairs from `FormData` dictionary | `application/x-www-form-urlencoded` |
| `MultipartFormData` | Files (`LocalFiles`, `ResourceFiles`) + fields (`FormData`, `FormDataParts`) | `multipart/form-data` (boundary auto-generated) |
| `Binary` | Raw bytes from `BinaryPayload` | `application/octet-stream` |
| `Stream` | File streamed from `FilePath` or `PathResource` | Auto-detected from file (see below) |

A user-supplied `Content-Type` header in `Headers` overrides the auto-generated one when a body is present.

### Which properties are used per body type

| `RequestBodyType` | Required properties | Ignored properties |
| --- | --- | --- |
| `Text` | `TextPayload`, `TextPayloadContentType`, `TextPayloadEncoding` | `FormData`, `BinaryPayload`, `LocalFiles`, `ResourceFiles`, `FilePath`, `PathResource`, `FormDataParts` |
| `FormUrlEncoded` | `FormData` | `TextPayload`, `BinaryPayload`, `LocalFiles`, `ResourceFiles`, `FilePath`, `PathResource`, `FormDataParts` |
| `MultipartFormData` | At least one of: `FormData`, `LocalFiles`, `ResourceFiles`, `FormDataParts` | `TextPayload`, `BinaryPayload`, `FilePath`, `PathResource` |
| `Binary` | `BinaryPayload` | Everything else |
| `Stream` | `FilePath` **or** `PathResource` (not both) | Everything else |

## Response Body Classification

The activity decides how to populate the output based on the response:

| Server response | Output field populated |
| --- | --- |
| Text content type (JSON, XML, text/*) | `TextContent` |
| File-like (image/*, video/*, audio/*, attachment, most application/*) | `File` (saved to disk) |
| Other binary | `BinaryContent` |
| HEAD request or empty body | All empty, `StatusCode` reflects the actual status |
| Null/no response (network error or response body read failure with ContinueOnError) | `StatusCode = 503`, error message in `TextContent` |

Setting `SaveResponseAsFile = true` forces any response to be saved as a file regardless of content type.

## Validation (Pre-Flight)

These checks run before any network call:

- `RequestUrl` must not be null or whitespace. **Exception:** when `AuthenticationType = Connector`, `RequestUrl` is optional — an empty operation path resolves to the connector base URL. In that mode `ConnectionId` is required instead.
- `MaxRedirects` ≥ 0.
- `RetryCount` ≥ 1 when `RetryPolicyType` is `Basic` or `ExponentialBackoff`; it is not checked under `None`.
- `InitialDelay` ≥ 0.
- `MaxRetryAfterDelay` ≥ 0.
- `Timeout` ≥ 0 (if set).
- When `ConnectivityType = PrivateRelay`, these combinations are rejected:
  - `AuthenticationType = Connector` — reported on the **Connectivity** property.
  - `AuthenticationType = NegotiatedAuthentication` — reported on the **Authentication** property.
  - `DisableSslVerification = True` — reported on the **Disable SSL verification** property.
  - A non-empty `ClientCertPath` — reported on the **Client certificate** property.
  - A `RequestUrl` that does not start with `http://` or `https://` — reported on the **Request URL** property.
- A header or an additional cookie whose name or value contains a carriage return, a line feed or a null character is rejected, reported on the **Headers** or **Additional cookies** property. This applies to `Direct` and `PrivateRelay` requests. A header that an Integration Service connection supplies gets the same check, reported on the **Connection** property. See [Line breaks in headers and cookies](#line-breaks-in-headers-and-cookies).

Failures throw `ArgumentException` / `ArgumentOutOfRangeException` immediately.

The five `PrivateRelay` combinations above are also workflow validation errors, so the designer flags them and blocks the run before the activity is reached. A transport option or URL given as an expression cannot be resolved at design time and is left to the run-time check above. The line-break rule is checked at run time only.

### Line breaks in headers and cookies

A name or value in `Headers` or `Cookies` (Additional cookies) that contains a carriage return (CR), a line feed (LF) or a null character (NUL) is rejected before anything is sent. Each of the three characters is enough, at any position, also at the end of the value.

- The activity throws `ArgumentOutOfRangeException`, reported on the **Headers** or **Additional cookies** property. The message names the entry and does not show its value.
- `ContinueOnError` does not turn this error into a response, and no retry is made. No request reaches the server, and a rejected cookie is not stored.
- Reason: HTTP ends a header line at a line break. The text after the break would be sent as a header line of its own, or as a second request on the same connection. [RFC 9110, section 5.5](https://www.rfc-editor.org/rfc/rfc9110.html#section-5.5) calls field values with CR, LF or NUL invalid and dangerous, and [section 2.2](https://www.rfc-editor.org/rfc/rfc9110.html#section-2.2) does not let a sender generate them.
- Changed in 2.6.0: earlier versions sent such a value as it was.
- What to do: remove the character before the value reaches the activity. The usual cause is a value read from a file, a spreadsheet cell or an email that keeps its line ending, for example a token: use `token.Trim()`. A line break in the middle of a value means that the text is not one header value. Check where the text comes from, and do not put text from an untrusted source into a header without a check.
- Headers that an Integration Service connection supplies (`AuthenticationType = Connector`) get the same check, after the connection is read and before the request is built. The activity throws `ArgumentOutOfRangeException`, reported on the **Connection** property. The message names the header and does not show its value. Nothing is sent to the target. What to do: correct the value in the connection, for example the API key or a header value, or sign in to the connection again. A change in the workflow does not correct it.
- A token that the connection returns after a `401` response gets the same check. A token with one of these characters is not used: the request is not sent again with that token, and the `401` response is handled as for every token refresh that fails. A retry policy that includes `401` still applies; a retry carries the first token.

A tab inside a value and any other printable text are not affected.

## Redirects

- `FollowRedirects = true` (default): the activity follows up to `MaxRedirects` (default 3) HTTP redirects automatically.
- `FollowRedirects = false`: redirect responses (3xx) are returned as-is.
- Redirects are handled at the transport level, and .NET drops the `Authorization` header from every redirect it follows, same-origin ones included.
- Under `ConnectivityType = PrivateRelay`, transport-level auto-redirect is switched off and the activity follows redirects itself, through the relay, for up to `MaxRedirects` hops. Each `Location` is resolved against the real endpoint — never against the gateway URL — and every followed hop is re-routed through the relay with a freshly fetched gateway token and the cookies stored for the new target.
- Still under `PrivateRelay`, a cross-origin 3xx is returned **unfollowed** with its `Location` header intact, so the request's own `Authorization` and `Cookie` headers, which the relay forwards unchanged, never reach a host the workflow did not name. A followed same-origin hop keeps the `Authorization` header, unlike a Direct redirect, because it goes to the origin the request was already sent to; an AWS SigV4 signature then no longer matches a hop to another path. A scheme change counts as another origin: a same-host `http`-to-`https` hop is *not* followed, because the scheme is part of the endpoint identity registered with the relay. Host names are compared in their punycode form, so a `Location` that names an internationalized host as `xn--…` is the same origin as a target typed in Unicode. The port is the one exception: because the on-premises hop rewrites `Host` to the host name without the port, a server that builds its `Location` from the received `Host` header names the scheme's default port, either by leaving the port out or by writing it (`http://host/…` and `http://host:80/…` are the same URL). Such a `Location`, on the target's own scheme and host, is followed on the **target's** port, since the scheme's default port on that host is not the endpoint the request was aimed at. A `Location` naming a different non-default port, a different host or a different scheme is still returned unfollowed. A body that cannot be replayed (a forward-only stream) also ends the chain. Method semantics match .NET: `300`/`301`/`302` downgrade `POST` to `GET` and drop the body, `303` downgrades anything but `GET`/`HEAD`, and `307`/`308` preserve both method and body. Exhausting `MaxRedirects` returns the last 3xx rather than throwing. Because the socket never follows anything, `[Transport] AllowAutoRedirect: False` is expected under `PrivateRelay` even when `FollowRedirects = True`.

## Private (Relay) Connectivity

`ConnectivityType = PrivateRelay` routes the request through the UiPath Relay gateway so it can reach an endpoint the robot cannot dial directly — typically a host inside a private network. Relay is transport only; the request the endpoint receives is unchanged.

**What changes on the wire**

- The request URL is rewritten to `<relayBase>/resolve<path and query>`, where `<relayBase>` is the Relay address resolved for the robot's own tenant. Fragments are dropped (they are never sent).
- `X-UIPATH-RELAY-HOST` carries the normalized origin of the real target — scheme, host and non-default port, with any userinfo stripped. An internationalized host name travels in its punycode (`xn--`) form, as it would in the `Host` header of a direct call.
- `x-uipath-internal-authorization: Bearer <token>` is added. It authorizes the robot to the gateway and is not the endpoint's credential. It is removed from the request again as soon as each send is over, so nothing outside the relay handler — the debug dump and the performance-testing export included — ever reads it back.
- An explicit `Host` header (for example the one AWS SigV4 signs) is removed before the relay headers are set.
- The on-premises hop rewrites `Host` to the host name without the port, so an AWS SigV4 signature validates only for endpoints on `80`/`443`.
- The gateway forwards the `Accountid` and `Tenantid` headers on to the on-premises endpoint.
- The workflow's own `Authorization` header, the method, the query and the body pass through unchanged, so header-based endpoint authentication composes with Relay. The `Cookie` header is preserved too, with any stored cookies for the target appended to it.
- Cookies keep working: they are stored and replayed against the **real endpoint** rather than pooled under the single gateway address, and `EnableCookies = false` suppresses the jar exactly as on a direct call. Attribution is by endpoint, not by socket peer, so a `Set-Cookie` the gateway itself emitted would also be stored against the endpoint the request was aimed at — unless it carries a `Domain` attribute naming the gateway, which the cookie store rejects.

**Identity per execution context**

- The robot must obtain a token with the `Relay.Consumer` scope. Every robot identity gets it in every cloud region: a signed-in Studio Desktop and attended robots through the interactive robot client, unattended and serverless robots through the robot service client. No role or tenant setting is involved, so **Test Request** and debug runs work like unattended runs.
- A host with no robot access provider, or one that does not advertise `AccessProviderV3` (the cancellable access-provider calls), fails before the provider is called, with `Private (Relay) connectivity is not available on this robot. Run this workflow on a newer version of the robot.`
- At run time the robot resolves the Relay address of **its own tenant**, which may not be the one Studio is connected to. A tenant without Relay enabled fails with `The Relay service address could not be resolved for this tenant. Confirm Relay is enabled for the tenant and retry.`
- A robot whose access provider returns no Relay token fails with `The Relay access token could not be obtained for this robot. Confirm the robot identity can request the Relay.Consumer scope and retry.`
- A token issued without the scope is not detected locally: the gateway answers `403` with `RBAC: access denied`. A token the gateway rejects (expired, or issued by another environment's Identity) gets `401`. A `4xx` with `Access to the host (…) is not allowed` means the host, scheme or port of the URL does not match an endpoint registered in Relay for that tenant.
- The three failures above that quote a message are **configuration** errors and are raised whatever `ContinueOnError` is set to: `ContinueOnError` only converts a transport failure (`HttpRequestException`) into a response, and none of these is one.
- A sample project that has to run unattended should be a background process (`requiresUserInteraction: false`), so no stored Windows credentials are needed to start the job.

**Timeouts**

| Limit | Value | Applies to |
| --- | --- | --- |
| `TimeoutInMiliseconds` | 10 000 ms by default | The whole activity call, client-side — every retry attempt and every relay redirect hop together. |
| Gateway route timeout | 310 s, fixed | One attempt at the gateway. |

Raising `TimeoutInMiliseconds` above 310 s does not extend a single attempt. `TlsProtocol` and the proxy settings govern only the robot to UiPath leg; the connection from the Relay client to the on-premises endpoint is made inside your network and is not configured here.

The 310 s cut-off arrives as a Cloudflare plain-text `504` — not the gateway's JSON envelope, so there is no `TraceId` to quote — and `504` is in the default `RetryStatusCodes`, so an endpoint that legitimately runs longer than that is retried instead of failing once: set `RetryPolicyType = None`, or remove `504` from `RetryStatusCodes`.

**Reading a Relay error**

A failure produced by the gateway is the gateway's answer, not the on-premises service's. The gateway replies with `Content-Type: application/json` and an `{"errorMessage", "statusCode", "traceId"}` envelope, and remaps `502` and `504` to `503` so intermediaries do not replace that body.

| Gateway status | What it means |
| --- | --- |
| `400` | `X-UIPATH-RELAY-HOST` missing in resolve mode. |
| `401` | Gateway token rejected (expired, bad signature, or issued by another environment's Identity), or missing tenant headers. |
| `403` | No token, or a token without the `Relay.Consumer` scope (`RBAC: access denied`); a restricted header; or access denied for the organization/tenant. |
| `404` | Every refusal about the endpoint — host not registered, scheme or port mismatch, no relay client connected — arrives as this one status; the `errorMessage` in the envelope is what tells them apart. |
| `503` | Relay API or cache unreachable — also the remap target for `502` and `504`. |

- The activity error is not enriched with the envelope. The gateway returns it as `application/json`, so it arrives on `Result.TextContent` like any other text body, and the `[Relay]` section of the debug dump also parses out `ErrorMessage` and `TraceId` when `SaveRawRequestResponse = true`. Only an unsuccessful response is parsed that way, so an endpoint that answers `2xx` with a payload of the same shape is not reported as a gateway refusal. The gateway marks its refusals with nothing a client can key on, so a *failing* endpoint answering in the same shape is parsed too; the section introduces the fields as `ResponseEnvelope (parsed from the response body…)` rather than as a proven gateway refusal, because nothing in the dump tells the two apart, as that notice itself says. Quote the `TraceId` rather than a bare status code. With `SaveResponseAsFile = true` the body is written to the file instead, and neither `TextContent` nor the `[Relay]` section carries the envelope; the section says so with its `ResponseEnvelope: (not parsed: …)` line.
- `503` is in the default `RetryStatusCodes`, so a gateway `503` (including a remapped `502`/`504`) is retried by the default `Basic` policy before it surfaces. The debug dump is built once, from the last attempt, so its `[Relay]` section describes that attempt only; use the `[Retry]` section for the per-attempt status codes.
- Retries stack: the gateway already retries an endpoint `503` once, on its own back-off, before the activity sees the answer, so each activity attempt can cost two calls to the endpoint.

## Debug Output

When `SaveRawRequestResponse = true`, `RawRequestDebuggingInfo` contains a structured text dump designed for **machine consumption**. An agent can parse this output to understand what happened at runtime and make quick adjustments to request parameters (change headers, fix auth, tune retry, adjust timeout) without re-running a full test cycle.

The dump is **redaction-safe**: credentials are stripped from both headers and URLs before the text is built, so it can be pasted into tickets or shared with support without leaking secrets. The specific fields that are redacted are called out in the section list below.

Sections in the output:

- **Timing** — start UTC, end UTC, elapsed ms.
- **Redirect** — whether a redirect occurred, initial vs. final URI. Credential-bearing query parameters are **redacted** in every printed URI: `X-Amz-Signature`, `X-Amz-Credential`, `X-Amz-Security-Token`, `Signature`, `sig`, `AWSAccessKeyId`, `password`, `passwd`, `secret`, `client_secret`, `client_assertion`, `assertion`, `access_token`, `refresh_token`, `id_token`, `token`, `api_key`, and `apikey` (covers AWS SigV4 presigned URLs, Azure SAS, OAuth parameters, and generic api-key/token links). The request body preview redacts the same keys. Redaction is applied to the display string only; redirect detection still compares the raw URIs, so a redirect that changes only a sensitive parameter is still reported.
- **Transport** — SSL protocol, cookie mode, redirect config, proxy settings (the proxy address is printed without any userinfo), client certificate path, auth type.
- **Retry history** — for each attempt: status code, delay waited, whether `Retry-After` was honored (and the raw vs. clamped value), exception if any, start/end timestamps.
- **Relay** — present only when the request was routed through the UiPath Relay gateway (`ConnectivityType = PrivateRelay`). Prints `OriginalUri` (the endpoint the workflow asked for), `RelayUri` (the gateway URL actually dialled) and `RelayHost`, with the same query-parameter redaction as the Redirect section. When the response body is the gateway's JSON error envelope, the section also prints `ErrorMessage`, `StatusCode`, and `TraceId` — quote the `TraceId` when raising a support ticket. When the body could not be parsed for them — saved to a file, not a text content type, or over 8 KB — the section says so with a `ResponseEnvelope: (not parsed: …)` line rather than staying silent. See [Private (Relay) Connectivity](#private-relay-connectivity).
- **Request headers** — all headers sent. Sensitive headers are **redacted**: `Authorization` and `Proxy-Authorization` show the scheme with the value replaced by `***redacted***`; `X-Amz-Security-Token`, `X-Amzn-Authorization`, `Cookie`, `Set-Cookie`, `X-Api-Key`, and `Api-Key` are fully replaced with `***redacted***`. The Relay gateway credential `x-uipath-internal-authorization` does not appear in this section at all: the relay handler removes it from the request once each send is over, so no reader outside that handler sees it. It stays in the redaction set as defence in depth. `X-UIPATH-RELAY-HOST` is intentionally **not** redacted — it names the routing target, carries no credential, and any URL userinfo is stripped before it is set.
- **Request body preview** — content type, size, and text preview truncated at 2000 characters. Multipart requests list each part with its name, type, and size, plus a preview of text parts. Form-encoded bodies are listed field by field. A form field or multipart part whose name is one of the credential keys listed under Redirect above (`password`, `client_secret`, `X-Amz-Security-Token` and the like) is shown as `***redacted***`, and a redacted part is never read.
- **Response headers** — all response + content headers. The same sensitive-header set is redacted as on the request; in practice `Set-Cookie` is the one that appears.
- **Response options** — file save settings, actual saved path and file size.
- **Response body preview** — text truncated at 2000 chars; binary shows length only; file responses are not previewed.

Use this output to:
- Confirm which `Authorization` scheme was sent (even though the value is redacted, the scheme — `Basic`, `Bearer`, `Negotiate` — is visible).
- See exact retry timing and whether the server's `Retry-After` was used.
- Detect redirect chains and verify the final URL.
- Inspect the actual `Content-Type` sent and received.
- Verify file save path and size for download responses.
- Confirm a request actually went through the relay, and capture the gateway `TraceId` when it did not.

If the debug assembly itself fails, the field contains an error message rather than crashing the activity.

## Content Type and File Extension Detection

### On requests (outbound)

When the body type is `Stream` or `MultipartFormData`, the activity auto-detects the `Content-Type` for each file:

1. **`IResource` files** (from `PathResource` or `ResourceFiles`) — the resource's own `MimeType` property is used if present. If `null`, falls back to step 2.
2. **Local files** (from `FilePath` or `LocalFiles`) — the file extension is looked up in a built-in map. Recognized extensions include: `.jpg`, `.png`, `.gif`, `.pdf`, `.json`, `.xml`, `.csv`, `.zip`, `.mp4`, `.docx`, `.xlsx`, `.pptx`, and ~30 more. Unknown extensions default to `application/octet-stream`.
3. **User override** — a `Content-Type` header in `Headers` overrides the auto-detected value for the main body (but not individual multipart parts).

### On responses (inbound)

The response `Content-Type` header drives two decisions:

**Body classification** — determines which output field is populated:
- **Text** if: `text/*`, `application/json`, `application/xml`, or any `application/*+json` / `application/*+xml` pattern, plus additional types like `application/javascript`, `application/yaml`, `application/sql`, `application/graphql`, `application/toml`, `application/markdown`.
- **File** if: `Content-Disposition` has a filename or is `attachment`/`inline`, or content type is `image/*`, `video/*`, `audio/*`, or an `application/*` type that is not JSON/XML/form-urlencoded/octet-stream.
- **Bytes** — everything else (including `application/octet-stream` without a filename).

**Auto-generated file extension** — when saving to disk and no filename is available from the server:
- Text responses get a mapped extension (e.g., `application/json` → `.json`, `text/html` → `.html`). Unknown text types get `.tmp`.
- File/stream responses get a reverse-mapped extension from the content type (e.g., `image/png` → `.png`). Unknown types get `.tmp`.
- Binary responses always get `.bin`.

## Parameter Configuration Guide

This section explains how to correctly configure each group of properties. Properties interact with each other — setting one may require or invalidate others. See [Defaults](#defaults) for the default value of each property.

### Basic Input

| Property | Type | How to use |
| --- | --- | --- |
| `Method` | Enum | `GET`, `POST`, `PUT`, `DELETE`, `HEAD`, `OPTIONS`, `PATCH`, `TRACE` |
| `RequestUrl` | String | **Required** (except with `Connector` auth). Full URL or just host+path (scheme defaults to `http://`; required under `PrivateRelay`). Always set `https://` explicitly for secure APIs. With `Connector` auth this is the operation path appended to the connector base URL and may be left empty. |
| `Parameters` | Dictionary | Query string key-value pairs. URI-escaped automatically. Appended to existing query strings. Connector-supplied parameters override same-key entries. |
| `Headers` | Dictionary | Request headers. Empty keys/values are silently skipped. `Content-Type` has special handling — see Request Body. Connector-supplied headers override same-key entries. |

### Request Body

Set `RequestBodyType` first — it determines which other properties are used.

| If `RequestBodyType` is… | Then set… | And leave empty… |
| --- | --- | --- |
| `None` | Nothing else | All body properties |
| `Text` | `TextPayload` (required), `TextPayloadContentType`, `TextPayloadEncoding` | `FormData`, `BinaryPayload`, file properties |
| `FormUrlEncoded` | `FormData` (required) | `TextPayload`, `BinaryPayload`, file properties |
| `MultipartFormData` | Any combination of: `FormData` (string fields), `LocalFiles` / `ResourceFiles` (file uploads), `FormDataParts` (typed parts with per-part content types and encoding) | `TextPayload`, `BinaryPayload`, `FilePath`, `PathResource` |
| `Binary` | `BinaryPayload` (required) | Everything else |
| `Stream` | `FilePath` **or** `PathResource` (one required, not both) | Everything else |

Notes:
- `TextPayloadContentType` defaults to `application/json`, but **set it explicitly** whenever you send a body — `application/json` for JSON, `application/xml` for XML, `text/plain` for plain text. Relying on the default leaves the request's intent implicit and is a common review/validation red flag; an explicit value guarantees the right `Content-Type` header.
- `TextPayloadEncoding` defaults to `UTF-8`. Override for legacy encodings.
- `FormDataParts` allows typed parts (`TextFormDataPart`, `BinaryFormDataPart`, `FileFormDataPart`) with per-part content types and encoding. Parts marked `IsExample = true` are skipped at runtime.
- For `Stream`, the `Content-Type` is auto-detected from the file extension (or `IResource.MimeType`). Override with a `Content-Type` header if needed.

### Client Options (Transport)

These affect the **connection pool** — changing any of these creates a separate pool (different connections than requests with different settings).

| Property | How to use |
| --- | --- |
| `DisableSslVerification` | Set `true` only for testing against self-signed certs. **Never in production.** |
| `TlsProtocol` | Leave as `Automatic` unless the server requires a specific version. `Tls13` requires server support. |
| `EnableCookies` | `true` = cookies persist in shared jar. `false` = cookies sent via manual header only. |
| `ProxySetting` | `None` = direct connection. `SystemDefault` = OS proxy. `Custom` = requires `ProxyConfiguration`. |
| `ProxyConfiguration` | Only used when `ProxySetting = Custom`. Set `Address`, optionally `BypassOnLocal`, `BypassList`, `ProxyCredentials`. When switching away from `Custom`, clear this. |
| `ClientCertPath` | Path to `.pfx`/`.p12` file, or a certificate subject name looked up in the current user's Personal store first, then Trusted Root; first match wins, password ignored. |
| `ClientCertPassword` / `ClientCertSecurePassword` | Password for the client certificate. Use one or the other, not both. Prefer `SecureString`. |

### Proxy Configuration

Use `ProxySetting` to choose how the request resolves proxy settings:

- `SystemDefault`: Uses the operating system proxy configuration (WinINET). This matches browser behavior, including PAC scripts and system-level bypass lists.
- `None`: Bypasses proxies entirely.
- `Custom`: Uses the provided `ProxyConfiguration` object. Set the proxy `Address`, optional `BypassOnLocal`/`BypassList`, and `ProxyCredentials` when required.

Switching proxy modes changes the underlying connection pool. If you move from `Custom` to `SystemDefault` or `None`, clear `ProxyConfiguration` to avoid confusion.

### Connectivity (Private Relay)

| Property | How to use |
| --- | --- |
| `ConnectivityType` | Leave as `Direct` unless the endpoint is unreachable from the robot. `PrivateRelay` changes only the route, not the URL you write. It rejects `Connector` and `NegotiatedAuthentication` authentication, the `DisableSslVerification` / `ClientCertPath` options, and a `RequestUrl` without a scheme; header-based authentication (`BasicUsernamePassword`, `OAuthToken`, `AwsSigV4`) is forwarded unchanged. |

- The robot must be able to obtain the `Relay.Consumer` scope, and the Relay address is resolved for the robot's own tenant — see [Private (Relay) Connectivity](#private-relay-connectivity) for what that means per execution context.
- The gateway ends each attempt after 310 seconds, so raising `TimeoutInMiliseconds` beyond that does not extend a single attempt.
