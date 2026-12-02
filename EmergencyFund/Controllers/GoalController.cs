using EmergencyFund.Contracts.Goal;
using EmergencyFund.Extensions;
using EmergencyFund.Services.Goals;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace EmergencyFund.Controllers
{
    [ApiController]
    [Authorize]
    [Route("api/goal")]
    public class GoalController : ControllerBase
    {
        private readonly IGoalService _goalService;
        public GoalController(IGoalService goalService)
        {
            _goalService = goalService;
        }
        [HttpGet]
        public async Task<ActionResult<GoalResponse>> Get()
        {
            var result = await _goalService.GetAsync(User.GetUserId());
            if (result is null)
                return NotFound(); 
            return result;
        }
        [HttpPut]
        public async Task<ActionResult<GoalResponse>> Set(SetGoalRequest request)
        {
            var goal = await _goalService.SetAsync(User.GetUserId(), request);
            return goal;
        }
        [HttpDelete]
        public async Task<IActionResult> Delete()
        {
            bool result = await _goalService.DeleteAsync(User.GetUserId());
            return result ? NoContent() : NotFound();
        }
    }
}
