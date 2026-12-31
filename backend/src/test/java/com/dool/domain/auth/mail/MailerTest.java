package com.dool.domain.auth.mail;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;

import com.dool.domain.user.entity.Provider;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;

@ExtendWith(OutputCaptureExtension.class)
class MailerTest {

    private final JavaMailSender sender = mock(JavaMailSender.class);

    @SuppressWarnings("unchecked")
    private Mailer mailer(String type, String host, String port, String from) {
        ObjectProvider<JavaMailSender> provider = mock(ObjectProvider.class);
        given(provider.getObject()).willReturn(sender);
        return new Mailer(new MailSettings(type, host, port, from), provider);
    }

    @Test
    void log면_메일을_보내지_않고_로그에_코드를_찍는다(CapturedOutput output) {
        Mailer mailer = mailer("log", "", "", "");
        PasswordResetMail mail = PasswordResetMail.code("me@dool.com", "012345");

        mailer.send(mail.to(), mail.subject(), mail.text());

        assertThat(mailer.isConfigured()).isTrue();
        assertThat(output).contains("me@dool.com").contains("인증 코드: 012345");
        verify(sender, never()).send(any(SimpleMailMessage.class));
    }

    @Test
    void smtp면_실제로_보내고_로그에_코드를_남기지_않는다(CapturedOutput output) {
        Mailer mailer = mailer("smtp", "smtp.test", "587", "dool@dool.com");
        PasswordResetMail mail = PasswordResetMail.code("me@dool.com", "012345");

        mailer.send(mail.to(), mail.subject(), mail.text());

        ArgumentCaptor<SimpleMailMessage> sent = ArgumentCaptor.forClass(SimpleMailMessage.class);
        verify(sender).send(sent.capture());
        assertThat(sent.getValue().getFrom()).isEqualTo("dool@dool.com");
        assertThat(sent.getValue().getTo()).containsExactly("me@dool.com");
        assertThat(sent.getValue().getText()).contains("012345");
        assertThat(output).doesNotContain("012345");
    }

    @Test
    void 종류가_비었거나_smtp_값이_빠지면_설정되지_않은_것으로_본다() {
        assertThat(mailer(null, null, null, null).isConfigured()).isFalse();
        assertThat(mailer("", "", "", "").isConfigured()).isFalse();
        assertThat(mailer("smtp", "", "587", "dool@dool.com").isConfigured()).isFalse();
        assertThat(mailer("smtp", "smtp.test", "", "dool@dool.com").isConfigured()).isFalse();
        assertThat(mailer("smtp", "smtp.test", "587", "").isConfigured()).isFalse();
        assertThat(mailer("smtp", "smtp.test", "587", "dool@dool.com").isConfigured()).isTrue();
    }

    @Test
    void 소셜_안내_메일은_가입한_방법을_알려_준다() {
        assertThat(PasswordResetMail.socialGuide("a@dool.com", Provider.KAKAO).text()).contains("카카오로 가입한 계정이에요");
        assertThat(PasswordResetMail.socialGuide("a@dool.com", Provider.NAVER).text()).contains("네이버로 가입한 계정이에요");
        assertThat(PasswordResetMail.socialGuide("a@dool.com", Provider.GOOGLE).text()).contains("Google로 가입한 계정이에요");
    }
}
