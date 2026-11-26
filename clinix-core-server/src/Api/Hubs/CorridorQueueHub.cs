using ClinixCore.Domain;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;

namespace ClinixCore.Api.Hubs;

/// <summary>
/// Real-time channel for a corridor's waiting-room screen(s). A connected client joins the group
/// for the one corridor it displays and then only ever receives server-initiated pushes (see
/// <see cref="SignalRQueueNotifier"/>) - there is no client-callable hub method that triggers a
/// queue transition itself; those only ever happen through the REST call-next/complete endpoints.
/// </summary>
[Authorize(Roles = RoleGroups.QueueVisibility)]
public sealed class CorridorQueueHub : Hub
{
    /// <summary>
    /// The path this hub is mapped to (see Program.cs's <c>app.MapHub&lt;CorridorQueueHub&gt;</c>) -
    /// shared with the JWT bearer handler's own query-string-token carve-out for it, since
    /// browsers can't set the Authorization header on the WebSocket/Server-Sent-Events transports
    /// SignalR falls back to.
    /// </summary>
    public const string Route = "/hubs/corridor-queue";

    public Task JoinCorridorGroup(Guid corridorId) =>
        Groups.AddToGroupAsync(Context.ConnectionId, CorridorQueueGroupNames.ForCorridor(corridorId));

    public Task LeaveCorridorGroup(Guid corridorId) =>
        Groups.RemoveFromGroupAsync(Context.ConnectionId, CorridorQueueGroupNames.ForCorridor(corridorId));
}
