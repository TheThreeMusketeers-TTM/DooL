package com.dool.domain.user;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.dool.domain.user.entity.Provider;
import com.dool.domain.user.entity.User;
import com.dool.domain.user.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest
@Transactional
class UserRepositoryTest {

    @Autowired
    private UserRepository userRepository;

    @Test
    void 소셜_회원을_저장하고_가입_방법과_고유_번호로_찾는다() {
        User saved = userRepository.save(User.ofSocial(Provider.KAKAO, "kakao-123", null));

        User found = userRepository.findByProviderAndProviderId(Provider.KAKAO, "kakao-123").orElseThrow();

        assertThat(found.getId()).isEqualTo(saved.getId());
        assertThat(found.getCreatedAt()).isNotNull();
        assertThat(found.hasCharacter()).isFalse();
    }

    @Test
    void 이메일_회원을_이메일로_찾는다() {
        userRepository.save(User.ofEmail("minji@dool.app", "encoded-password"));

        assertThat(userRepository.existsByEmail("minji@dool.app")).isTrue();
        assertThat(userRepository.findByEmail("minji@dool.app"))
                .get()
                .extracting(User::getProvider)
                .isEqualTo(Provider.EMAIL);
    }

    @Test
    void 소셜_가입에_EMAIL은_쓸_수_없다() {
        assertThatThrownBy(() -> User.ofSocial(Provider.EMAIL, "x", null))
                .isInstanceOf(IllegalArgumentException.class);
    }
}
