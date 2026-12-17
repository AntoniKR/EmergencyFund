using EmergencyFund.Contracts.Currencies;
using EmergencyFund.Services.Currencies;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using EmergencyFund.Extensions;

namespace EmergencyFund.Controllers
{
    [ApiController]
    [Authorize]
    [Route("api/currencies")]
    public class CurrenciesController : ControllerBase
    {
        private readonly ICurrencyService _currencyService;
        public CurrenciesController(ICurrencyService currencyService)
        {
            _currencyService = currencyService;
        }

        [HttpGet]
        public async Task<ActionResult<IReadOnlyList<CurrencyResponse>>> GetAll()
        {
            var result = await _currencyService.GetAllAsync(User.GetUserId());
            return Ok(result);
        }
        [HttpGet("{id}")]
        public async Task<ActionResult<CurrencyResponse>> GetById(Guid id)
        {
            var result = await _currencyService.GetByIdAsync(User.GetUserId(), id);
            if(result is null)
                return NotFound();

            return Ok(result);
        }
        [HttpPost]
        public async Task<ActionResult<CurrencyResponse>> Create(CreateCurrencyRequest request)
        {
            var currency = await _currencyService.CreateAsync(User.GetUserId(), request);

            return CreatedAtAction(nameof(GetById), new { id  = currency.Id }, currency);
        }
        [HttpDelete("{id}")]
        public async Task<IActionResult> Delete(Guid id)
        {
            bool result = await _currencyService.DeleteAsync(User.GetUserId(), id);
            return result ? NoContent() : NotFound();
        }

        [HttpPatch("{id}")]
        public async Task<ActionResult<CurrencyResponse>> Update(Guid id, UpdateCurrencyRequest request)
        {
            var result = await _currencyService.UpdateAsync(User.GetUserId(), id, request);
            if(result is null)
                return NotFound();
            return result;
        }
    }
}
