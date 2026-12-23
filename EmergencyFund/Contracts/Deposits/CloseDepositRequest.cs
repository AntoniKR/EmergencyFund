namespace EmergencyFund.Contracts.Deposits
{
    public record CloseDepositRequest(
        decimal? PayoutSum // Сумма накопительного счета при закрытии
        );

}
