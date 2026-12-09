namespace StudentHubAPI.Models.Dtos;

public sealed record CreateMaterialCommentRequest(string? Text);

public sealed record MaterialCommentDto(
    int Id,
    string Text,
    int AuthorId,
    string AuthorName,
    DateTime CreatedAt,
    bool CanDelete);
