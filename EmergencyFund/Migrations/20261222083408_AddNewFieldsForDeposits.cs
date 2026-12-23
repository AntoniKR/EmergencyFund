using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace EmergencyFund.Migrations
{
    /// <inheritdoc />
    public partial class AddNewFieldsForDeposits : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<DateOnly>(
                name: "ClosedAt",
                table: "Deposits",
                type: "date",
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "IsClosed",
                table: "Deposits",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<decimal>(
                name: "PayoutSum",
                table: "Deposits",
                type: "numeric",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "ClosedAt",
                table: "Deposits");

            migrationBuilder.DropColumn(
                name: "IsClosed",
                table: "Deposits");

            migrationBuilder.DropColumn(
                name: "PayoutSum",
                table: "Deposits");
        }
    }
}
