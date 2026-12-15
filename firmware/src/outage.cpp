#include "outage.h"

namespace luzcaiu {

uint64_t OutageDetector::OpenOutageMs(uint64_t now_mono_ms) const {
  if (state_ != State::kSemEnergia && state_ != State::kSuspeitaRetorno) return 0;
  return now_mono_ms > outage_start_mono_ ? now_mono_ms - outage_start_mono_ : 0;
}

Event OutageDetector::MaybeConfirmOutage(uint64_t now_mono_ms) {
  if (now_mono_ms - transition_start_mono_ < confirm_outage_ms_) return Event{};
  state_ = State::kSemEnergia;
  outage_start_mono_ = transition_start_mono_;
  outage_start_wall_ = transition_start_wall_;
  outages_ += 1;
  Event event;
  event.type = EventType::kQueda;
  event.at_mono_ms = outage_start_mono_;
  event.at_wall_ms = outage_start_wall_;
  return event;
}

Event OutageDetector::MaybeConfirmRestore(uint64_t now_mono_ms) {
  if (now_mono_ms - transition_start_mono_ < confirm_restore_ms_) return Event{};
  Event event;
  event.type = EventType::kRetorno;
  event.at_mono_ms = transition_start_mono_;
  event.at_wall_ms = transition_start_wall_;
  event.duration_ms = transition_start_mono_ - outage_start_mono_;
  state_ = State::kComEnergia;
  return event;
}

Event OutageDetector::Feed(uint64_t mono_ms, int64_t wall_ms, bool mains) {
  if (has_last_ && mono_ms < last_mono_) {
    invalid_ += 1;
    return Event{};
  }
  has_last_ = true;
  last_mono_ = mono_ms;
  const int64_t wall = wall_ms > 0 ? wall_ms : -1;

  switch (state_) {
    case State::kComEnergia:
      if (!mains) {
        state_ = State::kSuspeitaQueda;
        transition_start_mono_ = mono_ms;
        transition_start_wall_ = wall;
        return MaybeConfirmOutage(mono_ms);
      }
      break;
    case State::kSuspeitaQueda:
      if (mains && mono_ms - transition_start_mono_ >= confirm_outage_ms_) {
        // Samples esparsos: foi queda de verdade; retorno em confirmação.
        Event event = MaybeConfirmOutage(mono_ms);
        state_ = State::kSuspeitaRetorno;
        transition_start_mono_ = mono_ms;
        transition_start_wall_ = wall;
        return event;
      }
      if (mains) {
        flickers_ += 1;
        Event event;
        event.type = EventType::kOscilacao;
        event.at_mono_ms = transition_start_mono_;
        event.at_wall_ms = transition_start_wall_;
        event.duration_ms = mono_ms - transition_start_mono_;
        state_ = State::kComEnergia;
        return event;
      }
      return MaybeConfirmOutage(mono_ms);
    case State::kSemEnergia:
      if (mains) {
        state_ = State::kSuspeitaRetorno;
        transition_start_mono_ = mono_ms;
        transition_start_wall_ = wall;
        return MaybeConfirmRestore(mono_ms);
      }
      break;
    case State::kSuspeitaRetorno:
      if (!mains && mono_ms - transition_start_mono_ >= confirm_restore_ms_) {
        // Samples esparsos: retorno já confirmado; nova suspeita de queda.
        Event event = MaybeConfirmRestore(mono_ms);
        state_ = State::kSuspeitaQueda;
        transition_start_mono_ = mono_ms;
        transition_start_wall_ = wall;
        return event;
      }
      if (!mains) {
        state_ = State::kSemEnergia;  // retorno instável: mesma queda
      } else {
        return MaybeConfirmRestore(mono_ms);
      }
      break;
  }
  return Event{};
}

}  // namespace luzcaiu
